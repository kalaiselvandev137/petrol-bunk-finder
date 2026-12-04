
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '../../global.css';
import TrackingConsentModal from '../components/Tracking/TrackingConsentModal';
import UpdateGate from '../components/Update/UpdateGate';
import { AttendanceProvider, useAttendance } from '../context/AttendanceContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { useAutoTracking } from '../hooks/useAutoTracking';
import '../services/locationTask';
import {
  apiGetTrackingConsent,
  apiSaveTrackingConsent,
} from '../services/trackingApi';

// Tracking consent and automatic tracking
function TrackingGate() {
  const { user, token } = useAuth();
  const { checkedIn } = useAttendance();
  const [consent, setConsent] = useState(null);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    if (!user || !token || (user.Role && user.Role !== 'Sales_Man')) {
      setConsent(null);
      setDeclined(false);
      return;
    }

    apiGetTrackingConsent()
      .then((r) => setConsent(!!r.accepted))
      .catch(() => setConsent(null));
  }, [user, token]);

  // Tracking runs only between check-in and check-out
  useAutoTracking({
    enabled: consent === true && checkedIn,
    userKey: user?.Email,
  });

  const accept = async () => {
    try {
      await apiSaveTrackingConsent();
      setConsent(true);
    } catch {
      // User can retry
    }
  };

  return (
    <TrackingConsentModal
      visible={!!user && consent === false && !declined}
      onAccept={accept}
      onDecline={() => setDeclined(true)}
    />
  );
}

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'login';

    if (!user && !inAuthGroup) {
      router.replace('/login');
    } else if (user && inAuthGroup) {
      router.replace('/');
    }
  }, [user, isLoading, segments]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <UpdateGate />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />

        <Stack.Screen
          name="map"
          options={{ presentation: 'card' }}
        />

        <Stack.Screen
          name="account"
          options={{
            headerShown: true,
            title: 'My Account',
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="dealers"
          options={{
            headerShown: true,
            title: 'My Dealers',
            presentation: 'card',
          }}
        />
      </Stack>
      {!isLoading && <TrackingGate />}
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AttendanceProvider>
        <RootLayoutNav />
      </AttendanceProvider>
    </AuthProvider>
  );
}
