import * as Location from 'expo-location';
import { LocationObject, LocationSubscription } from 'expo-location';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { usePlaces } from './PlaceContext';

const WATCH_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.Highest,
  distanceInterval: 1,
  timeInterval: 5000,
};

async function watchLocation(onChange: (location: LocationObject) => void) {
  try {
    return await Location.watchPositionAsync(WATCH_OPTIONS, onChange);
  } catch (e) {
    // Android rejects when Google's Location Accuracy dialog is declined. GPS still works without it.
    console.warn('Watching location without improved accuracy', e);
    return await Location.watchPositionAsync({ ...WATCH_OPTIONS, mayShowUserSettingsDialog: false }, onChange);
  }
}

type LocationType = { lat: string; lon: string } | undefined;

type LocationContextType = {
  /** False while the permission is being checked or the prompt is open. */
  ready: boolean;
  granted: boolean;
  /** False when location is turned off for the whole device, whatever the permission is. */
  servicesEnabled: boolean;
  /** Prompts for permission, or opens the system settings when the prompt can no longer be shown. */
  requestPermission: () => Promise<void>;
  getLocation: () => LocationType;
  location: LocationType;
};

export const LocationContext = createContext<LocationContextType>({
  ready: false,
  granted: false,
  servicesEnabled: true,
  requestPermission: async () => {},
  getLocation: () => undefined,
  location: undefined,
});

export function LocationProvider({ children }: PropsWithChildren) {
  const { selectedStop } = usePlaces();
  const [ready, setReady] = useState(false);
  const [granted, setGranted] = useState(false);
  const [servicesEnabled, setServicesEnabled] = useState(true);
  const [location, setLocation] = useState<LocationObject>();
  const needsLocation = !selectedStop;

  const updateServicesEnabled = useCallback(async () => {
    try {
      setServicesEnabled(await Location.hasServicesEnabledAsync());
    } catch (e) {
      console.error('Checking location services failed', e);
    }
  }, []);

  // A selected stop works without location, so the prompt waits until the current location is selected.
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    const check = async () => {
      try {
        const { granted } = needsLocation
          ? await Location.requestForegroundPermissionsAsync()
          : await Location.getForegroundPermissionsAsync();
        if (!cancelled) setGranted(granted);
      } catch (e) {
        console.error('Checking location permission failed', e);
      } finally {
        if (!cancelled) setReady(true);
      }
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, [needsLocation]);

  // Both may have been changed in the system settings.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      Location.getForegroundPermissionsAsync()
        .then(({ granted }) => setGranted(granted))
        .catch((e) => console.error('Checking location permission failed', e));
      void updateServicesEnabled();
    });
    return () => subscription.remove();
  }, [updateServicesEnabled]);

  useEffect(() => {
    if (!granted) return;
    let cancelled = false;
    let subscription: LocationSubscription | undefined;
    watchLocation(setLocation)
      .then((started) => {
        if (cancelled) started.remove();
        else subscription = started;
      })
      .catch((e) => console.error('Watching location failed', e))
      // After the watch starts, because its dialog may have just turned location on.
      .finally(() => void updateServicesEnabled());
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [granted, updateServicesEnabled]);

  const requestPermission = async () => {
    const { granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
    if (!granted && !canAskAgain) {
      await Linking.openSettings();
      return;
    }
    const result = await Location.requestForegroundPermissionsAsync();
    setGranted(result.granted);
  };

  const getLocation = () => {
    if (!location) return undefined;
    return {
      lat: location.coords.latitude.toString(),
      lon: location.coords.longitude.toString(),
    };
  };

  return (
    <LocationContext.Provider
      value={{
        ready,
        granted,
        servicesEnabled,
        requestPermission,
        getLocation,
        location: getLocation(),
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export const useLocationContext = () => useContext(LocationContext);
