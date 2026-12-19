import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import apiurl from './apiendpoint';

// Must match channelId used by the server (services/pushService.js)
export const CHECKIN_CHANNEL = 'checkin-reminders';
const TOKEN_KEY = 'expo_push_token';

// Show reminders even while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function post(path, token, body) {
  // React Native's fetch has no timeout of its own: without this a bad network hangs forever
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${apiurl()}/attendance${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Push registration failed (${res.status})`);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ask for notification permission, get this phone's Expo push token and give it to the
 * server so the dashboard-controlled check-in reminders can reach it.
 * Safe to call on every login / app start. Never throws.
 */
export async function registerForPush(authToken) {
  try {
    if (!Device.isDevice) return null; // simulators can't receive push

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHECKIN_CHANNEL, {
        name: 'Check-in reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#2563EB',
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return null;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: pushToken } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);

    await post('/apiregisterpushtoken', authToken, { token: pushToken, platform: Platform.OS });
    await AsyncStorage.setItem(TOKEN_KEY, pushToken);
    return pushToken;
  } catch (e) {
    console.warn('Push registration:', e.message);
    return null;
  }
}

/** Stop reminders for this phone (call while the auth token is still valid, i.e. on logout). */
export async function unregisterPush(authToken) {
  try {
    const pushToken = await AsyncStorage.getItem(TOKEN_KEY);
    if (pushToken && authToken) await post('/apiunregisterpushtoken', authToken, { token: pushToken });
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch (e) {
    console.warn('Push unregister:', e.message);
  }
}

/** Remove reminders still sitting in the notification tray (after a successful check-in). */
export const clearDeliveredReminders = () =>
  Notifications.dismissAllNotificationsAsync().catch(() => {});