import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import apiurl from '../services/apiendpoint';
import { useAuth } from './AuthContext';

// One socket.io connection for the whole app, using the same login token as the REST API.
// While it is connected the server lists this employee as "online", which is what puts the
// green dot next to them on the web dashboard (My Team → Team attendance).
// The app is "online" while it is open; it goes offline when sent to the background or closed.
const SocketContext = createContext({ socket: null, connected: false });

export function SocketProvider({ children }) {
  const { token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!token) return undefined; // logged out → no connection

    const s = io(apiurl(), {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelayMax: 10000,
    });
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('connect_error', (e) => console.warn('socket:', e.message));

    // go offline promptly in the background, come back online when the app is opened again
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        if (!s.connected) s.connect();
      } else if (state === 'background') {
        s.disconnect();
      }
    });

    setSocket(s);
    return () => {
      sub.remove();
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [token]);

  const value = useMemo(() => ({ socket, connected }), [socket, connected]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
