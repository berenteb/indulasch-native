import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType } from 'expo-haptics';
import { useQuery } from 'react-query';

import { useLocationContext } from '../components/LocationContext';
import { usePlaces } from '../components/PlaceContext';
import { useSettingsContext } from '../components/SettingsContext';
import { BkkService } from '../services/bkk.service';

const bkkService = new BkkService();

export function useDepartures() {
  const { getRadius, getHapticsEnabled, getDeparturesLimit } = useSettingsContext();
  const { getLocation, granted, location } = useLocationContext();
  const { selectedStop } = usePlaces();
  return useQuery(
    // Per place, so switching never shows the departures of the previous one.
    ['departures', selectedStop?.id ?? 'currentLocation'],
    async () => {
      if (selectedStop) return await bkkService.getStopDepartures(selectedStop.id, getDeparturesLimit());
      const location = getLocation();
      if (!location || !granted) return;
      try {
        return await bkkService.getDepartures(location.lat, location.lon, getRadius(), getDeparturesLimit());
      } catch (e) {
        console.error(e);
        throw e;
      }
    },
    {
      enabled: !!selectedStop || (granted && !!location),
      onSuccess: async () => {
        if (getHapticsEnabled()) await impactAsync(ImpactFeedbackStyle.Light);
      },
      onError: async () => {
        if (getHapticsEnabled()) await notificationAsync(NotificationFeedbackType.Error);
      },
      refetchInterval: 5000,
    }
  );
}
