import * as Application from 'expo-application';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';
import apiurl from './apiendpoint';

export const installedVersionCode = () =>
  Number(Application.nativeBuildVersion) || 0; // Android versionCode

/**
 * Returns { update, force, info } or null if nothing to do / offline.
 */
// export async function checkForUpdate() {
//   if (Platform.OS !== 'android') return null;
//   try {
//     const res = await fetch(apiurl('/app/apigetlatestversion'));
//     const json = await res.json();
//     const info = json?.data;
//     if (!info) return null;

//     const current = installedVersionCode();
//     if (info.versionCode <= current) return null;

//     const force =
//       !!info.forceUpdate || current < (Number(info.minSupportedVersionCode) || 0);

//     return { info, force, current };
//   } catch {
//     return null; // offline or server down: never block the app
//   }
// }

export async function checkForUpdate() {
  if (Platform.OS !== 'android') return null;
  try {
    const url = `${apiurl().replace(/\/$/, '')}/app/apigetlatestversion`;
    console.log('UPDATE url:', url);
    const res = await fetch(url);
    const text = await res.text();
    console.log('UPDATE response:', res.status, text.slice(0, 300));
    const info = JSON.parse(text)?.data;
    if (!info) return null;

    const current = installedVersionCode();
    console.log('UPDATE versions:', { current, server: info.versionCode });
    if (info.versionCode <= current) return null;

    const force =
      !!info.forceUpdate || current < (Number(info.minSupportedVersionCode) || 0);
    return { info, force, current };
  } catch (e) {
    console.log('UPDATE error:', String(e));
    return null;
  }
}

/**
 * Download APK with progress, verify sha256 size sanity, open the installer.
 * onProgress(0..1)
 */
export async function downloadAndInstall(info, onProgress) {
  const target = `${FileSystem.cacheDirectory}fuelpay-sales-${info.versionCode}.apk`;

  // remove stale file from a failed attempt
  try {
    await FileSystem.deleteAsync(target, { idempotent: true });
  } catch {}

  const task = FileSystem.createDownloadResumable(info.apkUrl, target, {}, (p) => {
    if (p.totalBytesExpectedToWrite > 0 && onProgress) {
      onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
    }
  });

  const result = await task.downloadAsync();
  if (!result || result.status !== 200) {
    throw new Error('Download failed. Check your connection and try again.');
  }

  // Integrity: file size must match what the server recorded.
  // (SHA-256 can be added with expo-crypto if you want a full hash check.)
  if (info.fileSize) {
    const stat = await FileSystem.getInfoAsync(result.uri);
    if (!stat.exists || stat.size !== info.fileSize) {
      await FileSystem.deleteAsync(result.uri, { idempotent: true });
      throw new Error('Downloaded file is incomplete. Please try again.');
    }
  }

  const contentUri = await FileSystem.getContentUriAsync(result.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    flags: 1 | 268435456, // FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK
    type: 'application/vnd.android.package-archive',
  });
}
