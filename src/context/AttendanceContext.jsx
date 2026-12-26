import * as FileSystem from 'expo-file-system/legacy'; // SDK 53 or older: 'expo-file-system'
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import apiurl from '../services/apiendpoint';
import { isAttendanceActiveToday, setAttendanceActive } from '../services/attendanceState';
import { stopLocationTask } from '../services/locationTask';
import { clearDeliveredReminders } from '../services/pushNotifications';
import { checkAuthFailure } from '../services/session';
import { endTrackingSession, istDate } from '../services/trackingApi';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';

// Mount path of attendanceRouter on your server (app.use('/attendance', attendanceRouter))
const BASE = '/attendance';

const AttendanceContext = createContext(null);

async function api(path, token, { method = 'GET', body } = {}) {
  const res = await fetch(`${apiurl()}${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || json.error || `Request failed (${res.status})`);
  }
  return json;
}

const withTimeout = (p, ms) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

// Messages shown when a task is blocked
const BLOCK_COPY = {
  CHECKIN_REQUIRED: ['Check-in required', 'Please check in first. You can update DPD, field updates and dealers only after checking in.'],
  CHECKED_OUT: ['Already checked out', 'You have checked out for today, so this task is locked.'],
  ON_LEAVE: ['You are on leave', 'You are marked on leave today.'],
};

export function AttendanceProvider({ children }) {
  const { token, user } = useAuth();
  const { socket, connected, ensureConnected } = useSocket();
  const lastRefresh = useRef(0);
  // same rule as the server: only Sales_Man is held to the check-in rule
  const mustCheckIn = !user?.Role || user.Role === 'Sales_Man';
  const [policy, setPolicy] = useState({ enforceCheckIn: true, blockAfterCheckOut: false });
  const [record, setRecord] = useState(null);
  // gate.blocked = forgot to check out on an earlier day → must "Request check-in" first
  const [gate, setGate] = useState(null);
  const [localActive, setLocalActive] = useState(false); // fallback when offline
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // ignore a record left over from yesterday if the app stayed open past midnight
  const attendance = record && record.date === istDate() ? record : null;
  const checkedIn = attendance ? !!attendance.checkInAt && !attendance.checkOutAt : localActive;
  const onLeave = (attendance?.status || '').toLowerCase().startsWith('leave');

  const refresh = useCallback(async () => {
    if (!token) return;
    lastRefresh.current = Date.now();
    try {
      const json = await api('/apigetmyattendancetoday', token);
      const rec = json.attendance || null;
      const active = !!rec?.checkInAt && !rec?.checkOutAt;
      const pol = json.policy ? { ...json.policy } : null;
      setRecord(rec);
      setGate(json.gate || null);
      if (pol) setPolicy(pol);
      setLocalActive(active);
      await setAttendanceActive(active);
      return { rec, policy: pol };
    } catch {
      setLocalActive(await isAttendanceActiveToday()); // offline: trust this phone
      return null;
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setRecord(null);
      setGate(null);
      setLocalActive(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    refresh();
  }, [token, refresh]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  // Live updates over the socket, so attendance stays in step with the dashboard:
  //  • (re)connected → re-sync, because anything that happened while offline was missed
  //  • a notification about attendance (check-in request approved / rejected / expired) → re-sync
  useEffect(() => {
    if (connected && Date.now() - lastRefresh.current > 3000) refresh();
  }, [connected, refresh]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNotify = (n) => {
      if (String(n?.link || '').includes('my-attendance')) refresh();
    };
    socket.on('notify', onNotify);
    return () => socket.off('notify', onNotify);
  }, [socket, refresh]);

  // Why is a task blocked right now? null = allowed.
  const blockReason = (rec, pol) => {
    if (!mustCheckIn || pol.enforceCheckIn === false) return null;
    if ((rec?.status || '').toLowerCase().startsWith('leave')) return 'ON_LEAVE';
    if (!rec?.checkInAt) return 'CHECKIN_REQUIRED';
    if (rec.checkOutAt && pol.blockAfterCheckOut) return 'CHECKED_OUT';
    return null;
  };

  const showBlocked = (code, message) => {
    const [title, text] = BLOCK_COPY[code] || BLOCK_COPY.CHECKIN_REQUIRED;
    Alert.alert(title, message || text, [
      { text: 'Cancel', style: 'cancel' },
      ...(code === 'CHECKIN_REQUIRED' ? [{ text: 'Go to check-in', onPress: () => router.navigate('/') }] : []),
    ]);
  };

  /**
   * Call before any task is done (DPD update, field update, dealer edit / visit ...):
   *   if (!(await ensureCheckedIn())) return;
   * Shows the "Check in first" alert and returns false when the task must not go ahead.
   */
  const ensureCheckedIn = useCallback(async () => {
    let code = blockReason(attendance, policy);
    if (!code) return true;
    // they may have checked in from the web / another phone: confirm with the server before blocking
    const fresh = await refresh();
    if (fresh) {
      const rec = fresh.rec && fresh.rec.date === istDate() ? fresh.rec : null;
      code = blockReason(rec, fresh.policy || policy);
    } else if (localActive && code === 'CHECKIN_REQUIRED') {
      code = null; // offline and this phone knows they checked in
    }
    if (!code) return true;
    showBlocked(code);
    return false;
  }, [attendance, policy, localActive, refresh, mustCheckIn]);

  // The server said no (428) even though the app thought it was fine: sync up and tell them
  const handleServerBlock = useCallback(async (code, message) => {
    await refresh();
    showBlocked(code || 'CHECKIN_REQUIRED', message);
  }, [refresh]);

const checkIn = async () => {
  setBusy(true);
  ensureConnected(); // make sure the dashboard sees this employee online (don't wait for it)
  try {
    // 1. location (unchanged)
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') throw new Error('Location permission is required to check in.');
    let pos;
    try {
      pos = await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        15000
      );
    } catch {
      throw new Error('Could not get your location. Turn on GPS and try again.');
    }

    // 2. live selfie
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    if (!cam.granted) throw new Error('Camera permission is required to verify your face.');

    const shot = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      cameraType: ImagePicker.CameraType.front,
      allowsEditing: false,
      quality: 0.6,
    });
    if (shot.canceled) return; // user backed out, no error

    const asset = shot.assets[0];

    // 3. upload selfie + location together
    const res = await FileSystem.uploadAsync(`${apiurl()}${BASE}/apicheckin`, asset.uri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'selfie',
      mimeType: asset.mimeType || 'image/jpeg',
      parameters: {
        latitude: String(pos.coords.latitude),
        longitude: String(pos.coords.longitude),
      },
      headers: { Authorization: `Bearer ${token}` },
    });

    let json = {};
    try { json = JSON.parse(res.body); } catch {}
    if (res.status < 200 || res.status >= 300 || json.success === false) {
      // expired / rejected login: log out cleanly instead of showing "Check-in failed (403)"
      if (await checkAuthFailure({ status: res.status, body: res.body, token })) {
        throw new Error('Your session has expired. Please log in again, then check in.');
      }
      if (json.code === 'CHECKOUT_MISSING') refresh(); // switch the card to "Request check-in"
      throw new Error(json.message || `Check-in failed (${res.status})`);
    }

    await setAttendanceActive(true);
    setLocalActive(true);
    setRecord(json.attendance);
    clearDeliveredReminders(); // remove the "time to check in" notifications
  } finally {
    setBusy(false);
  }
};

  const checkOut = async () => {
    setBusy(true);
    ensureConnected();
    try {
      // best-effort location; checking out must work even without GPS
      let point = {};
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.granted) {
          const p = await withTimeout(
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            8000
          );
          point = { latitude: p.coords.latitude, longitude: p.coords.longitude };
        }
      } catch {}

      // if this fails (offline) we throw before touching tracking, so the trail keeps recording
      const json = await api('/apicheckout', token, { method: 'POST', body: point });

      await setAttendanceActive(false);
      try {
        await stopLocationTask();
        await endTrackingSession(); // uploads leftovers + closes the session while the token is valid
      } catch (e) {
        console.warn('Tracking cleanup failed', e);
      }
      setLocalActive(false);
      setRecord(json.attendance);
    } finally {
      setBusy(false);
    }
  };

  // Forgot yesterday's check-out: send both times, the top role approves on the web dashboard.
  // Once approved the check-out is saved and check-in works again, stamped with `checkIn`.
  const requestCheckIn = async ({ prevCheckOut, checkIn: checkInTime, reason }) => {
    const json = await api('/apirequestcheckin', token, {
      method: 'POST',
      body: { prevCheckOut, checkIn: checkInTime, reason },
    });
    await refresh();
    return json;
  };

  // { used, limit } of this month's check-in requests
  const requestUsage = () => api('/apirequestcheckin/used', token);

  return (
    <AttendanceContext.Provider
      value={{ attendance, gate, checkedIn, onLeave, loading, busy, refresh, checkIn, checkOut, requestCheckIn, requestUsage, ensureCheckedIn, handleServerBlock }}
    >
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance() {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error('useAttendance must be used within AttendanceProvider');
  return ctx;
}
