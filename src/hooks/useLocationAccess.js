import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

// Set to false if you only want "While using the app" to be mandatory.
// Background ("Allow all the time") is what lets the trail keep recording with the screen off.
export const REQUIRE_BACKGROUND = true;

/**
 * Watches the three things the app needs to work for a salesman:
 *   1. foreground location permission
 *   2. background ("all the time") permission  (optional, see REQUIRE_BACKGROUND)
 *   3. the phone's GPS / location switch
 *
 * state.problem is one of: null | 'permission' | 'background' | 'gps'
 * canAsk is false once Android/iOS will no longer show the system dialog (user must open Settings).
 */
export function useLocationAccess(enabled) {
  const [state, setState] = useState({ checking: true, problem: null, canAsk: true });

  const check = useCallback(async () => {
    try {
      const fg = await Location.getForegroundPermissionsAsync();
      if (fg.status !== 'granted') return setState({ checking: false, problem: 'permission', canAsk: fg.canAskAgain });

      if (!(await Location.hasServicesEnabledAsync())) return setState({ checking: false, problem: 'gps', canAsk: true });

      if (REQUIRE_BACKGROUND) {
        const bg = await Location.getBackgroundPermissionsAsync();
        if (bg.status !== 'granted') return setState({ checking: false, problem: 'background', canAsk: bg.canAskAgain });
      }
      setState({ checking: false, problem: null, canAsk: true });
    } catch {
      // never lock someone out because the check itself failed
      setState({ checking: false, problem: null, canAsk: true });
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    check();
    // re-check when they come back from Settings, and now and then in case GPS is switched off later
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    const timer = setInterval(check, 20000);
    return () => { sub.remove(); clearInterval(timer); };
  }, [enabled, check]);

  return { ...state, recheck: check };
}
