import { MaterialIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Text, useThemeColor } from '../Themed';

interface StopToDestinationProps {
  stopName: string;
  headsign: string;
}

/** Spells out which name is the boarding stop and which is the direction. Uses the same stop icon as the list. */
export function StopToDestination({ stopName, headsign }: StopToDestinationProps) {
  const tint = useThemeColor({}, 'tint');
  const secondaryText = useThemeColor({}, 'secondaryText');

  return (
    <View>
      {!!stopName && (
        <View style={styles.row} accessible>
          <View style={styles.rail}>
            <MaterialIcons name='place' size={22} color={tint} />
            <View style={[styles.line, { backgroundColor: secondaryText }]} />
          </View>
          <View style={[styles.texts, styles.spaced]}>
            <Text style={[styles.label, { color: secondaryText }]}>Innen indul</Text>
            <Text style={styles.name}>{stopName}</Text>
          </View>
        </View>
      )}
      <View style={styles.row} accessible>
        <View style={styles.rail}>
          <MaterialIcons name='flag' size={22} color={tint} />
        </View>
        <View style={styles.texts}>
          <Text style={[styles.label, { color: secondaryText }]}>Irány</Text>
          <Text style={styles.name}>{headsign}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rail: {
    width: 30,
    alignItems: 'center',
  },
  line: {
    flex: 1,
    width: 2,
    marginVertical: 4,
    borderRadius: 1,
    opacity: 0.4,
  },
  texts: {
    flex: 1,
  },
  spaced: {
    paddingBottom: 16,
  },
  label: {
    fontSize: 13,
  },
  name: {
    fontSize: 17,
  },
});
