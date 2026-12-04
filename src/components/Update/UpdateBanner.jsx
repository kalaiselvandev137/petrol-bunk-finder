import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
const NAVY = '#0B2559';
const MINT = '#7DF3E6';

// Slim inline banner for optional updates. Tap opens the modal.


export default function UpdateBanner({ update, onPress, onClose }) {
  const insets = useSafeAreaInsets();
  if (!update || update.force) return null;
  return (
    <View
      style={{
        backgroundColor: NAVY,
        paddingTop: insets.top + 10,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <TouchableOpacity style={{ flex: 1 }} onPress={onPress}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>
          Update available — v{update.info.versionName}
        </Text>
        <Text style={{ color: MINT, fontSize: 12 }}>Tap to download and install</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Text style={{ color: '#fff', fontSize: 18 }}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}
