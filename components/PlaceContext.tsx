import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react';

import { StopGroup } from '../types/stops.type';

const STORAGE_KEY = '@indulasch/places';

type PlacesState = {
  /** Newest first. */
  savedStops: StopGroup[];
  selectedId: string | null;
};

type PlaceContextType = {
  savedStops: StopGroup[];
  /** The stop whose departures are shown, or null for the current location. */
  selectedStop: StopGroup | null;
  /** Also saves the stop if it is new. */
  selectStop: (stop: StopGroup) => void;
  selectCurrentLocation: () => void;
  /** Removing the selected stop goes back to the current location. */
  removeStop: (id: string) => void;
};

const PlaceContext = createContext<PlaceContextType>({
  savedStops: [],
  selectedStop: null,
  selectStop: () => {},
  selectCurrentLocation: () => {},
  removeStop: () => {},
});

export function PlaceProvider({ children }: PropsWithChildren) {
  const [loading, setLoading] = useState(true);
  const [{ savedStops, selectedId }, setPlaces] = useState<PlacesState>({ savedStops: [], selectedId: null });

  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!stored) return;
        const { savedStops, selectedId } = JSON.parse(stored);
        setPlaces({ savedStops: savedStops ?? [], selectedId: selectedId ?? null });
      } catch (e) {
        console.error('Error loading places:', e);
      }
    };
    load().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ savedStops, selectedId })).catch((e) =>
      console.error('Error saving places:', e)
    );
  }, [loading, savedStops, selectedId]);

  // The location prompt depends on the selected place, so nothing below may start before it is known.
  if (loading) return null;

  return (
    <PlaceContext.Provider
      value={{
        savedStops,
        selectedStop: savedStops.find(({ id }) => id === selectedId) ?? null,
        selectStop: (stop) =>
          setPlaces(({ savedStops }) => ({
            savedStops: savedStops.some(({ id }) => id === stop.id) ? savedStops : [stop, ...savedStops],
            selectedId: stop.id,
          })),
        selectCurrentLocation: () => setPlaces(({ savedStops }) => ({ savedStops, selectedId: null })),
        removeStop: (removedId) =>
          setPlaces(({ savedStops, selectedId }) => ({
            savedStops: savedStops.filter(({ id }) => id !== removedId),
            selectedId: selectedId === removedId ? null : selectedId,
          })),
      }}
    >
      {children}
    </PlaceContext.Provider>
  );
}

export const usePlaces = () => useContext(PlaceContext);
