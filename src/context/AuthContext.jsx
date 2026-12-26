import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import apiurl from "../services/apiendpoint";
import { stopLocationTask } from "../services/locationTask";
import { unregisterPush } from "../services/pushNotifications";
import {
  STORAGE_KEYS,
  isTokenExpired,
  msUntilMidnightIST,
  registerSessionHandler,
  todayIST,
} from "../services/session";
import { endTrackingSession } from "../services/trackingApi";

const AuthContext = createContext(null);

// Shown on the login screen after the app logged itself out
const NOTICES = {
  midnight: "You were logged out at 12 AM. Please log in again to start your day.",
  expired: "Your session has expired. Please log in again.",
  rejected: "Your session has ended. Please log in again.",
};

const withTimeout = (p, ms) =>
  Promise.race([p, new Promise((resolve) => setTimeout(resolve, ms))]);

// removeItem works on every AsyncStorage version (multiRemove was renamed to removeMany in v3)
const clearStoredSession = () =>
  Promise.all(Object.values(STORAGE_KEYS).map((key) => AsyncStorage.removeItem(key)));

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // refs so timers / the fetch hook always see the latest values
  const tokenRef = useRef(null);
  const loginDateRef = useRef(null);
  const loggingOut = useRef(false);

  // Clears the session. `reason` is set when the APP logs out by itself (midnight / dead token);
  // a manual logout from Settings passes nothing.
  const performLogout = useCallback(async (reason) => {
    if (loggingOut.current || !tokenRef.current) return;
    loggingOut.current = true;
    const current = tokenRef.current;
    try {
      // Server / phone cleanup is best-effort and time-boxed as ONE unit. Before, a hanging network
      // call (push unregister has no timeout in React Native) froze the logout forever, silently,
      // and left `loggingOut` stuck so every later tap did nothing.
      // Manual logout stops this phone's check-in reminders. An automatic (midnight) logout keeps
      // them, so tomorrow's "time to check in" reminder still reaches the phone.
      await withTimeout(
        (async () => {
          if (!reason) await unregisterPush(current).catch(() => {});
          await stopLocationTask().catch((e) => console.warn("stopLocationTask failed", e));
          await endTrackingSession().catch((e) => console.warn("endTrackingSession failed", e));
        })(),
        6000
      );
    } catch (e) {
      console.warn("Logout cleanup failed", e);
    } finally {
      // Always end the local session, whatever happened above
      try {
        await clearStoredSession();
      } catch (e) {
        console.warn("Could not clear stored session", e);
      }
      tokenRef.current = null;
      loginDateRef.current = null;
      setNotice(reason ? NOTICES[reason] || NOTICES.rejected : null);
      setUser(null);
      setToken(null);
      loggingOut.current = false;
    }
  }, []);

  // let services/session.js (fetch hook, socket) end the session when the server says it is dead
  useEffect(
    () =>
      registerSessionHandler({
        getToken: () => tokenRef.current,
        onExpired: (reason) => performLogout(reason === "expired" ? "expired" : "rejected"),
      }),
    [performLogout]
  );

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const [storedUser, storedToken, storedDate] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.user),
        AsyncStorage.getItem(STORAGE_KEYS.token),
        AsyncStorage.getItem(STORAGE_KEYS.loginDate),
      ]);
      if (storedUser && storedToken) {
        // The app may have been closed over midnight (timers don't run then), or the token may have died
        const newDay = !!storedDate && storedDate !== todayIST();
        if (newDay || isTokenExpired(storedToken)) {
          await clearStoredSession();
          setNotice(newDay ? NOTICES.midnight : NOTICES.expired);
          return;
        }
        // sessions saved before this version had no login date: count them as logged in today
        if (!storedDate) await AsyncStorage.setItem(STORAGE_KEYS.loginDate, todayIST());
        tokenRef.current = storedToken;
        loginDateRef.current = storedDate || todayIST();
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      }
    } catch (e) {
      console.error("Failed to load auth", e);
    } finally {
      setIsLoading(false);
    }
  };

  // ---- automatic logout at 12 AM (India time) ----------------------------------------------------
  useEffect(() => {
    if (!token) return undefined;
    let timer;

    const crossedMidnight = () => {
      const day = loginDateRef.current;
      if (day && day !== todayIST()) {
        performLogout("midnight");
        return true;
      }
      return false;
    };

    // Fires right after 12:00 AM while the app is open. Re-checked in chunks of ≤5 min so a long
    // timer or a changed phone clock can't make it late.
    const schedule = () => {
      timer = setTimeout(() => {
        if (!crossedMidnight()) schedule();
      }, Math.min(msUntilMidnightIST() + 1000, 5 * 60 * 1000));
    };
    schedule();

    // timers are paused while the app is in the background → check again when it comes back
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") crossedMidnight();
    });

    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [token, performLogout]);

  const login = async (email, password) => {
    if (!email || !password) {
      throw new Error("Email and password are required");
    }

    let response;
    try {
      response = await fetch(`${apiurl()}/auth/apilogin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Client: 'mobile' → the server issues a token that is valid until 12 AM (IST)
        body: JSON.stringify({ Email: email, Password: password, Client: "mobile" }),
      });
    } catch (e) {
      throw new Error("Unable to reach the server. Check your connection.");
    }

    let data;
    try {
      data = await response.json();
    } catch (e) {
      throw new Error("Unexpected response from server");
    }

    if (!response.ok) {
      throw new Error(data?.message || "Invalid email or password");
    }

    const apiUser = data.user;
    if (!apiUser || !apiUser.token) {
      throw new Error(data?.message || "Login response was missing required data");
    }

    // Separate the token from the user profile before storing/using
    const { token: authToken, ...userData } = apiUser;
    const today = todayIST();

    await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(userData));
    await AsyncStorage.setItem(STORAGE_KEYS.token, authToken);
    await AsyncStorage.setItem(STORAGE_KEYS.loginDate, today);

    tokenRef.current = authToken;
    loginDateRef.current = today;
    setNotice(null);
    setUser(userData);
    setToken(authToken);

    return userData;
  };

  const logout = () => performLogout();

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, logout, notice, clearNotice: () => setNotice(null) }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}