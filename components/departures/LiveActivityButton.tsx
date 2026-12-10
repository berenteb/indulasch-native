import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { Departure } from '../../types/departures.type';
import { useLiveActivity } from '../LiveActivityContext';
import { useThemeColor } from '../Themed';

interface LiveActivityButtonProps {
  departure: Departure;
}

/** Pins the departure to the Lock Screen and Dynamic Island. Renders nothing where that is not possible. */
export function LiveActivityButton({ departure }: LiveActivityButtonProps) {
  const { available, activeTripId, activeStopId, toggle } = useLiveActivity();
  const tint = useThemeColor({}, 'tint');
  const secondary = useThemeColor({}, 'secondaryText');
  if (!available) return null;

  const isActive = activeTripId === departure.tripId && activeStopId === departure.stopId;
  return (
    <Pressable
      onPress={() => toggle(departure)}
      hitSlop={8}
      style={[styles.button, !isActive && styles.inactive]}
      accessibilityRole='button'
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={isActive ? 'Követés leállítása' : 'Követés a zárolási képernyőn'}
    >
      <MaterialIcons name='push-pin' size={22} color={isActive ? tint : secondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 30,
    minHeight: 30,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactive: {
    opacity: 0.6,
  },
});
