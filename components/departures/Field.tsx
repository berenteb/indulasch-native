import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Departure } from '../../types/departures.type';
import { useLiveActivity } from '../LiveActivityContext';
import { DepartureRow } from './DepartureRow';
import { SwipeToPin } from './SwipeToPin';

interface FieldProps {
  departure: Departure;
}

export function Field({ departure }: FieldProps) {
  const router = useRouter();
  const { available, activeTripId, activeStopId, toggle } = useLiveActivity();
  const { style, headsign, stopName, alert, departureText } = departure;
  const pinned = available && activeTripId === departure.tripId && activeStopId === departure.stopId;

  return (
    <SwipeToPin enabled={available} pinned={pinned} onToggle={() => toggle(departure)}>
      <Pressable
        onPress={() => {
          router.push({
            pathname: 'details',
            params: { departureTripId: departure.tripId, departureStopId: departure.stopId },
          });
        }}
        style={({ pressed }) => pressed && styles.pressed}
        accessibilityRole='button'
        accessibilityLabel={[
          style.icon.text,
          `irány: ${headsign}`,
          `innen indul: ${stopName}`,
          departureText,
          !!alert && alert.length > 0 && 'figyelmeztetés',
        ]
          .filter(Boolean)
          .join(', ')}
        accessibilityState={{ selected: pinned }}
        // The swipe is not reachable with VoiceOver, so it is offered as a custom action too.
        accessibilityActions={
          available
            ? [{ name: 'togglePin', label: pinned ? 'Követés leállítása' : 'Követés a zárolási képernyőn' }]
            : undefined
        }
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'togglePin') toggle(departure);
        }}
      >
        <DepartureRow departure={departure} pinned={pinned} />
      </Pressable>
    </SwipeToPin>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
});
