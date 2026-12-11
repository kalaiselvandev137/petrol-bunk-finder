import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useState } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Text, TouchableOpacity, View } from 'react-native';
import { BUTTON_SHADOW, COLORS } from '../../constants/theme';

const COPY = {
  permission: {
    icon: 'location-outline',
    title: 'Location access is required',
    body: 'Petrol Maps needs your location to check you in, record your visits and show dealers near you. Please allow location access to continue.',
    action: 'Allow location',
  },
  background: {
    icon: 'navigate-circle-outline',
    title: 'Allow location "all the time"',
    body: 'Your route is recorded between check-in and check-out, even when the screen is off. Please choose "Allow all the time" for Petrol Maps.',
    action: 'Allow all the time',
  },
  gps: {
    icon: 'locate-outline',
    title: 'Turn on your phone\'s location',
    body: 'GPS is switched off. Turn on Location in your phone settings to continue.',
    action: 'Turn on location',
  },
};

/**
 * Full-screen block shown until location is fully allowed. It cannot be dismissed.
 * `access` comes from useLocationAccess().
 */
export default function LocationGate({ access }) {
  const [busy, setBusy] = useState(false);
  const { problem, canAsk, recheck } = access;
  if (!problem) return null;
  const copy = COPY[problem];

  const act = async () => {
    setBusy(true);
    try {
      if (problem === 'permission') {
        if (canAsk) await Location.requestForegroundPermissionsAsync();
        else await Linking.openSettings();
      } else if (problem === 'background') {
        // on Android 11+ the system sends them to the Settings screen to pick "Allow all the time"
        if (canAsk) await Location.requestBackgroundPermissionsAsync();
        else await Linking.openSettings();
      } else if (problem === 'gps') {
        if (Platform.OS === 'android') {
          try { await Location.enableNetworkProviderAsync(); } catch { await Linking.openSettings(); }
        } else {
          await Linking.openSettings();
        }
      }
    } finally {
      await recheck();
      setBusy(false);
    }
  };

  const needsSettings = !canAsk && problem !== 'gps';

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View className="flex-1 bg-[#0B2559] items-center justify-center px-8">
        <View className="w-24 h-24 rounded-full bg-[#0A5BFF] items-center justify-center mb-6">
          <Ionicons name={copy.icon} size={48} color="#FFFFFF" />
        </View>
        <Text className="text-white text-2xl font-bold text-center">{copy.title}</Text>
        <Text className="text-[#BFD0F0] text-center text-base mt-3 leading-6">{copy.body}</Text>

        {needsSettings && (
          <Text className="text-[#7DF3E6] text-center text-sm mt-4">
            Open Settings → Permissions → Location and choose {problem === 'background' ? '"Allow all the time"' : '"Allow"'}.
          </Text>
        )}

        <TouchableOpacity
          onPress={act}
          disabled={busy}
          activeOpacity={0.85}
          className="mt-8 w-full bg-[#00E0C6] rounded-2xl py-4 items-center"
          style={BUTTON_SHADOW}
        >
          {busy ? (
            <ActivityIndicator color={COLORS.navy} />
          ) : (
            <Text className="text-[#0B2559] font-bold text-base">{needsSettings ? 'Open Settings' : copy.action}</Text>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
}
