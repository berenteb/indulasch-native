import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react';

import { StopGroup } from '../types/stops.type';

const STORAGE_KEY = '@indulasch/places';

type PlacesState = {
  /** Newest first. */
  savedStops: StopGroup[];
  /** Kept apart from the saved ones, because a stop can be watched without saving it. */
  selectedStop: StopGroup | null;
};

type PlaceContextType = {
  savedStops: StopGroup[];
  /** The stop whose departures are shown, or null for the current location. */
  selectedStop: StopGroup | null;
  selectStop: (stop: StopGroup) => void;
  selectCurrentLocation: () => void;
  isSaved: (id: string) => boolean;
  /** Saves the stop, or removes it if it is already saved. Does not change which stop is shown. */
  toggleSaved: (stop: StopGroup) => void;
};

const PlaceContext = createContext<PlaceContextType>({
  savedStops: [],
  selectedStop: null,
  selectStop: () => {},
  selectCurrentLocation: () => {},
  isSaved: () => false,
  toggleSaved: () => {},
});

export function PlaceProvider({ children }: PropsWithChildren) {
  const [loading, setLoading] = useState(true);
  const [{ savedStops, selectedStop }, setPlaces] = useState<PlacesState>({ savedStops: [], selectedStop: null });

  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!stored) return;
        const { savedStops, selectedStop } = JSON.parse(stored);
        setPlaces({ savedStops: savedStops ?? [], selectedStop: selectedStop ?? null });
      } catch (e) {
        console.error('Error loading places:', e);
      }
    };
    load().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ savedStops, selectedStop })).catch((e) =>
      console.error('Error saving places:', e)
    );
  }, [loading, savedStops, selectedStop]);

  // The location prompt depends on the selected place, so nothing below may start before it is known.
  if (loading) return null;

  return (
    <PlaceContext.Provider
      value={{
        savedStops,
        selectedStop,
        selectStop: (selectedStop) => setPlaces((places) => ({ ...places, selectedStop })),
        selectCurrentLocation: () => setPlaces((places) => ({ ...places, selectedStop: null })),
        isSaved: (stopId) => savedStops.some(({ id }) => id === stopId),
        toggleSaved: (stop) =>
          setPlaces(({ savedStops, selectedStop }) => ({
            savedStops: savedStops.some(({ id }) => id === stop.id)
              ? savedStops.filter(({ id }) => id !== stop.id)
              : [stop, ...savedStops],
            selectedStop,
          })),
      }}
    >
      {children}
    </PlaceContext.Provider>
  );
}

export const usePlaces = () => useContext(PlaceContext);
