import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Glass } from './Glass';
import { usePlaces } from './PlaceContext';
import { Text, useThemeColor } from './Themed';

/** Shows whose departures are listed. Opens the place list, and goes back to the current location in one tap. */
export function PlaceBar() {
  const tint = useThemeColor({}, 'tint');
  const { push } = useRouter();
  const { selectedStop, selectCurrentLocation } = usePlaces();
  const name = selectedStop?.name ?? 'Jelenlegi hely';

  return (
    <View style={styles.container}>
      <Glass isInteractive style={styles.place}>
        <Pressable
          onPress={() => push('places')}
          style={styles.placePressable}
          accessibilityRole='button'
          accessibilityLabel={`Hely: ${name}`}
          accessibilityHint='Másik hely választása'
        >
          <MaterialIcons name={selectedStop ? 'place' : 'my-location'} size={20} color={tint} />
          <Text numberOfLines={1} style={styles.name}>
            {name}
          </Text>
          <MaterialIcons name='expand-more' size={24} color={tint} />
        </Pressable>
      </Glass>
      {selectedStop && (
        <Glass isInteractive style={styles.reset}>
          <Pressable
            onPress={selectCurrentLocation}
            style={styles.resetPressable}
            accessibilityRole='button'
            accessibilityLabel='Vissza a jelenlegi helyre'
          >
            <MaterialIcons name='my-location' size={22} color={tint} />
          </Pressable>
        </Glass>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 10,
    marginBottom: 10,
  },
  place: {
    flex: 1,
    height: 44,
    borderRadius: 22,
  },
  placePressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  name: {
    flex: 1,
    fontFamily: 'OpenSansBold',
  },
  reset: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  resetPressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
