import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

const STORAGE_KEY = '@indulasch/pinIntroSeen';

/** Called when the intro is closed, so it comes back if the app is killed while it is still open. */
export async function markPinIntroSeen() {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, 'true');
  } catch (e) {
    console.warn('Saving pin intro state failed', e);
  }
}

/** Opens the pin intro once, the first time `ready` is true while the calling screen is in front. */
export function usePinIntro(ready: boolean) {
  const router = useRouter();
  const isFocused = useIsFocused();
  const openedRef = useRef(false);
  const shouldCheck = ready && isFocused;

  useEffect(() => {
    if (!shouldCheck || openedRef.current) return;
    let cancelled = false;
    void (async () => {
      try {
        if ((await AsyncStorage.getItem(STORAGE_KEY)) || cancelled) return;
        openedRef.current = true;
        router.push('/pin-intro');
      } catch (e) {
        console.warn('Pin intro state unavailable', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [shouldCheck, router]);
}
