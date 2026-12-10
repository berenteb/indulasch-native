import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { configureDepartureReminderHandler } from '../services/departureReminder.service';
import {
  endActivity,
  isLiveActivityAvailable,
  refreshStoredActivity,
  restoreActivity,
  startActivity,
  StoredActivity,
} from '../services/liveActivity.service';
import { Departure } from '../types/departures.type';

/** How often the selected trip is re-fetched while the app is in the foreground. */
const REFRESH_INTERVAL_MS = 30 * 1000;
/** Restoring touches native modules and storage; it can wait until the first screen is up. */
const RESTORE_DELAY_MS = 1000;

type LiveActivityContextValue = {
  /** False on Android, iPad, and when Live Activities are turned off. The UI hides the control then. */
  available: boolean;
  activeTripId: string | null;
  activeStopId: string | null;
  /** Starts the activity for this departure, replaces the running one, or stops it if it is the same. */
  toggle: (departure: Departure) => void;
};

const LiveActivityContext = createContext<LiveActivityContextValue>({
  available: false,
  activeTripId: null,
  activeStopId: null,
  toggle: () => {},
});

export function LiveActivityProvider({ children }: PropsWithChildren) {
  const [available, setAvailable] = useState(false);
  const [active, setActiveState] = useState<StoredActivity | null>(null);
  const [isForeground, setIsForeground] = useState(AppState.currentState === 'active');
  // Refresh callbacks run from timers and AppState events, so they read the latest state from a ref.
  const activeRef = useRef<StoredActivity | null>(null);
  const busyRef = useRef(false);

  const setActive = useCallback((stored: StoredActivity | null) => {
    activeRef.current = stored;
    setActiveState(stored);
  }, []);

  const refresh = useCallback(async () => {
    if (!activeRef.current || busyRef.current) return;
    busyRef.current = true;
    try {
      const { stored } = await refreshStoredActivity();
      setActive(stored);
    } catch (e) {
      console.warn('Live Activity update failed', e);
    } finally {
      busyRef.current = false;
    }
  }, [setActive]);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    configureDepartureReminderHandler();
  }, []);

  // Deferred past the first frames so app launch is not slowed down.
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const timeout = setTimeout(async () => {
      setAvailable(isLiveActivityAvailable());
      try {
        const restored = await restoreActivity();
        if (restored) {
          setActive(restored);
          void refresh();
        }
      } catch (e) {
        console.warn('Restoring Live Activity failed', e);
      }
    }, RESTORE_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [refresh, setActive]);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const subscription = AppState.addEventListener('change', (state) => {
      const foreground = state === 'active';
      setIsForeground(foreground);
      if (foreground) {
        // The user may have toggled Live Activities in Settings while away.
        setAvailable(isLiveActivityAvailable());
        void refresh();
      }
    });
    return () => subscription.remove();
  }, [refresh]);

  // Only ticks in the foreground; the native countdown keeps running on its own in the background.
  const activeId = active?.activityId;
  useEffect(() => {
    if (!activeId || !isForeground) return;
    const interval = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [activeId, isForeground, refresh]);

  const toggle = useCallback(
    (departure: Departure) => {
      void (async () => {
        const current = activeRef.current;
        try {
          if (current && current.tripId === departure.tripId && current.stopId === departure.stopId) {
            setActive(null);
            await endActivity(current);
            return;
          }
          setActive(await startActivity(departure));
        } catch (e) {
          console.warn('Live Activity toggle failed', e);
          setActive(null);
          setAvailable(isLiveActivityAvailable());
        }
      })();
    },
    [setActive]
  );

  return (
    <LiveActivityContext.Provider
      value={{
        available,
        activeTripId: active?.tripId ?? null,
        activeStopId: active?.stopId ?? null,
        toggle,
      }}
    >
      {children}
    </LiveActivityContext.Provider>
  );
}

export function useLiveActivity() {
  return useContext(LiveActivityContext);
}
