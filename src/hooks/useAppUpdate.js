import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { checkForUpdate } from '../services/appUpdate';

const MIN_GAP_MS = 60 * 1000; // don't hit the server more than once a minute

export default function useAppUpdate() {
  const [update, setUpdate] = useState(null); // { info, force, current }
  const [dismissedCode, setDismissedCode] = useState(null);
  const lastCheck = useRef(0);

  const check = useCallback(async () => {
    const now = Date.now();
    if (now - lastCheck.current < MIN_GAP_MS) return;
    lastCheck.current = now;
    const result = await checkForUpdate();
    setUpdate(result);
  }, []);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  const dismiss = useCallback(() => {
    if (update && !update.force) setDismissedCode(update.info.versionCode);
  }, [update]);

  const visible = !!update && (update.force || dismissedCode !== update.info.versionCode);

  return { update, visible, dismiss, recheck: check };
}
