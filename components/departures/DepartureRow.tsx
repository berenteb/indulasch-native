import { MaterialIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Departure } from '../../types/departures.type';
import { Text, useThemeColor } from '../Themed';
import { Headsign } from './Headsign';
import { Route } from './Route';
import { TimeText } from './TimeText';

interface DepartureRowProps {
  departure: Departure;
  pinned: boolean;
}

/** How a departure looks in the list, without any interaction. Also used by the pin intro. */
export function DepartureRow({ departure, pinned }: DepartureRowProps) {
  const backgroundColor = useThemeColor({}, 'contentBackground');
  const secondaryText = useThemeColor({}, 'secondaryText');
  const tint = useThemeColor({}, 'tint');
  const { style, headsign, stopName, alert, departureText, isDelayed } = departure;

  return (
    <View style={[styles.row, { backgroundColor }]}>
      <View style={styles.route}>
        <Route style={style} />
      </View>
      <View style={styles.destination}>
        <Headsign headsign={headsign} numberOfLines={2} style={styles.headsign} />
        <View style={styles.stop}>
          <MaterialIcons name='place' size={14} color={secondaryText} />
          <Text numberOfLines={1} style={[styles.stopName, { color: secondaryText }]}>
            {stopName}
          </Text>
          {!!alert && alert.length > 0 && <MaterialIcons name='error-outline' size={16} color='orange' />}
        </View>
      </View>
      <View style={styles.time}>
        <TimeText departureText={departureText} isDelayed={isDelayed} />
        {pinned && <MaterialIcons name='push-pin' size={16} color={tint} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    minHeight: 60,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  // Icon + box badge, so destinations line up when a route has a narrower round badge.
  route: {
    minWidth: 95,
  },
  destination: {
    flex: 1,
  },
  headsign: {
    flex: 0,
    textAlign: 'left',
  },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stopName: {
    flexShrink: 1,
    fontSize: 13,
  },
  time: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
