import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Departure } from '../../types/departures.type';
import { Text } from '../Themed';
import { RouteName } from './RouteName';

const START_SECONDS = 4 * 60;

interface LockScreenPreviewProps {
  departure: Departure;
  /** Counts down while active; faded and still otherwise. */
  active: boolean;
}

/** A picture of the Live Activity for the intro. Dark in both themes, like the lock screen card it stands for. */
export function LockScreenPreview({ departure, active }: LockScreenPreviewProps) {
  const [seconds, setSeconds] = useState(START_SECONDS);

  useEffect(() => {
    if (!active) return;
    setSeconds(START_SECONDS);
    const interval = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(interval);
  }, [active]);

  return (
    <View
      style={[styles.card, !active && styles.inactive]}
      accessible
      accessibilityLabel={`Minta a zárolási képernyőről: ${departure.style.icon.text}, ${departure.headsign}, visszaszámlálással`}
    >
      <RouteName style={departure.style} />
      <View style={styles.names}>
        <Text numberOfLines={1} style={styles.headsign}>
          {departure.headsign}
        </Text>
        <Text numberOfLines={1} style={styles.stop}>
          {departure.stopName}
        </Text>
      </View>
      <Text style={styles.countdown}>
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
  },
  inactive: {
    opacity: 0.35,
  },
  names: {
    flex: 1,
  },
  headsign: {
    color: 'white',
    fontFamily: 'OpenSansBold',
  },
  stop: {
    color: '#A1A1A6',
    fontSize: 13,
  },
  countdown: {
    color: '#30D158',
    fontFamily: 'OpenSansBold',
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
});
