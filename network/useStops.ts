import { useEffect, useState } from 'react';
import { useQuery } from 'react-query';

import { useLocationContext } from '../components/LocationContext';
import { BkkService } from '../services/bkk.service';
import { StopGroup } from '../types/stops.type';
import { distanceInMeters } from '../utils/distance';

const NEARBY_RADIUS = 1000;
const NEARBY_COUNT = 5;
const MIN_QUERY_LENGTH = 2;
const TYPING_DELAY_MS = 300;

const bkkService = new BkkService();

export type NearbyStop = StopGroup & { distance: number };

export function useNearbyStops() {
  const { granted, location } = useLocationContext();
  // Three decimals are about 100 m, so standing still or GPS noise does not trigger new requests.
  const lat = location && Number(location.lat).toFixed(3);
  const lon = location && Number(location.lon).toFixed(3);
  return useQuery(
    ['nearbyStops', lat, lon],
    async (): Promise<NearbyStop[]> => {
      if (!location) return [];
      const stops = await bkkService.getNearbyStops(location.lat, location.lon, NEARBY_RADIUS);
      const from = { lat: Number(location.lat), lon: Number(location.lon) };
      return stops
        .map((stop) => ({ ...stop, distance: distanceInMeters(from, stop) }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, NEARBY_COUNT);
    },
    { enabled: granted && !!location, keepPreviousData: true, staleTime: 60 * 1000 }
  );
}

export function useStopSearch(text: string) {
  const trimmed = text.trim();
  const [query, setQuery] = useState(trimmed);
  useEffect(() => {
    const timeout = setTimeout(() => setQuery(trimmed), TYPING_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [trimmed]);

  const active = trimmed.length >= MIN_QUERY_LENGTH;
  const search = useQuery(['stopSearch', query], () => bkkService.searchStops(query), {
    enabled: active && query.length >= MIN_QUERY_LENGTH,
    keepPreviousData: true,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  return {
    /** False while the text is too short to search for. */
    active,
    stops: search.data,
    isError: search.isError,
    isSearching: active && (query !== trimmed || search.isFetching),
  };
}
