import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import apiurl from '../services/apiendpoint';
import { isAttendanceActiveToday } from '../services/attendanceState';
import { verifySession } from '../services/session';
import { useAuth } from './AuthContext';

// One socket.io connection for the whole app, using the same login token as the REST API.
// While it is connected the server lists this employee as "online", which is what puts the
// green dot next to them on the web dashboard (My Team → Team attendance), and it is how the
// phone hears about attendance changes (e.g. a check-in request approved on the dashboard).
//
// Connection rules
//  • connects as soon as someone is logged in, disconnects on logout / 12 AM logout
//  • reconnects by itself (no attempt limit) and a watchdog re-checks every 15 s while the app is open
//  • app in the foreground  → always connected
//  • app in the background  → stays connected while the employee is CHECKED IN (the tracking service
//    keeps the app alive then, so they remain "online" at work); otherwise it goes offline promptly
//  • a rejected token ("Unauthorized"/"Token expired") is verified with the server and, if the session
//    is really dead, the app logs out instead of retrying forever
const STAY_ONLINE_WHEN_CHECKED_IN = true;
const WATCHDOG_MS = 15000;

const SocketContext = createContext({
  socket: null,
  connected: false,
  ensureConnected: async () => false,
});

export function SocketProvider({ children }) {
  const { token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return undefined; // logged out → no connection

    const s = io(apiurl(), {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 10000,
    });
    socketRef.current = s;

    // (re)open the connection if it is down and socket.io is not already retrying by itself
    const kick = () => {
      if (!s.connected && !s.active) s.connect();
    };

    s.on('connect', () => setConnected(true));
    s.on('disconnect', (reason) => {
      setConnected(false);
      // the server closed it on purpose → socket.io will not retry on its own
      if (reason === 'io server disconnect' && AppState.currentState === 'active') s.connect();
    });
    s.on('connect_error', (e) => {
      console.warn('socket:', e.message);
      // token problem → ask the server; a dead session logs the user out (see services/session.js)
      if (/unauthorized|expired|inactive/i.test(e.message || '')) verifySession();
    });

    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'active') {
        kick();
      } else if (state === 'background') {
        const stayOnline = STAY_ONLINE_WHEN_CHECKED_IN && (await isAttendanceActiveToday().catch(() => false));
        if (!stayOnline && AppState.currentState === 'background') s.disconnect();
      }
    });

    // watchdog: covers a socket that silently died (network switch, sleeping radio, …)
    const watchdog = setInterval(() => {
      if (AppState.currentState === 'active') kick();
    }, WATCHDOG_MS);

    setSocket(s);
    return () => {
      sub.remove();
      clearInterval(watchdog);
      s.removeAllListeners();
      s.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [token]);

  // Resolves true once connected (or false after `timeoutMs`). Used before attendance actions so
  // the dashboard sees the employee online / gets the update straight away.
  const ensureConnected = useCallback((timeoutMs = 4000) => {
    return new Promise((resolve) => {
      const s = socketRef.current;
      if (!s) return resolve(false);
      if (s.connected) return resolve(true);
      let timer;
      const done = (ok) => {
        clearTimeout(timer);
        s.off('connect', onConnect);
        resolve(ok);
      };
      const onConnect = () => done(true);
      timer = setTimeout(() => done(false), timeoutMs);
      s.on('connect', onConnect);
      if (!s.active) s.connect();
    });
  }, []);

  const value = useMemo(() => ({ socket, connected, ensureConnected }), [socket, connected, ensureConnected]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
