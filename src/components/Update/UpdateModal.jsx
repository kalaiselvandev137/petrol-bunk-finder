import { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { downloadAndInstall } from '../../services/appUpdate';

// Colors from your theme: navy #0B2559, blue #0A5BFF, mint #7DF3E6
const NAVY = '#0B2559';
const BLUE = '#0A5BFF';

const formatMB = (b) => (b ? `${(b / (1024 * 1024)).toFixed(1)} MB` : '');

export default function UpdateModal({ visible, update, onDismiss }) {
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!update) return null;
  const { info, force } = update;

  const start = async () => {
    setError('');
    setBusy(true);
    setProgress(0);
    try {
      await downloadAndInstall(info, setProgress);
    } catch (e) {
      const msg = String(e?.message || e);
      setError(msg || 'Update failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={force ? undefined : onDismiss}>
      <View style={{ flex: 1, backgroundColor: 'rgba(11,37,89,0.55)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 22 }}>
          <Text style={{ color: NAVY, fontSize: 20, fontWeight: '800' }}>
            {force ? 'Update required' : 'New update available'}
          </Text>
          <Text style={{ color: '#5B6B8C', marginTop: 4 }}>
            Version {info.versionName}
            {info.fileSize ? `  •  ${formatMB(info.fileSize)}` : ''}
          </Text>

          {!!info.releaseNotes && (
            <ScrollView persistentScrollbar={true} style={{ maxHeight: 160, marginTop: 14 }}>
              <Text style={{ color: NAVY, lineHeight: 20 }}>{info.releaseNotes}</Text>
            </ScrollView>
          )}

          {busy && (
            <View style={{ marginTop: 18 }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: '#E6ECF8', overflow: 'hidden' }}>
                <View style={{ height: 8, width: `${Math.round(progress * 100)}%`, backgroundColor: BLUE }} />
              </View>
              <Text style={{ color: '#5B6B8C', marginTop: 6, textAlign: 'center' }}>
                Downloading… {Math.round(progress * 100)}%
              </Text>
            </View>
          )}

          {!!error && <Text style={{ color: '#D93025', marginTop: 12 }}>{error}</Text>}

          <TouchableOpacity
            disabled={busy}
            onPress={start}
            style={{
              backgroundColor: BLUE,
              borderRadius: 16,
              paddingVertical: 14,
              alignItems: 'center',
              marginTop: 20,
              opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
                {error ? 'Retry' : 'Update now'}
              </Text>
            )}
          </TouchableOpacity>

          {!force && !busy && (
            <TouchableOpacity onPress={onDismiss} style={{ alignItems: 'center', marginTop: 14 }}>
              <Text style={{ color: '#5B6B8C', fontWeight: '600' }}>Later</Text>
            </TouchableOpacity>
          )}

          <Text style={{ color: '#8A97B3', fontSize: 12, marginTop: 14, textAlign: 'center' }}>
            Android will ask you to confirm the install. If prompted, allow "Install unknown apps" for this app.
          </Text>
        </View>
      </View>
    </Modal>
  );
}
