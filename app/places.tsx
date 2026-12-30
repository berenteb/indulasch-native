import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { PropsWithChildren, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocationContext } from '../components/LocationContext';
import { usePlaces } from '../components/PlaceContext';
import { PlaceRow } from '../components/places/PlaceRow';
import { SwipeAction } from '../components/SwipeAction';
import { Text, useThemeColor } from '../components/Themed';
import { useNearbyStops, useStopSearch } from '../network/useStops';
import { StopGroup } from '../types/stops.type';

function formatDistance(meters: number) {
  return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  const secondaryText = useThemeColor({}, 'secondaryText');
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: secondaryText }]} accessibilityRole='header'>
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Bottom sheet for choosing whose departures the home screen lists. Swiping a stop saves it, or removes a saved one. */
export default function Places() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const backgroundColor = useThemeColor({}, 'sheetBackground');
  const contentBackground = useThemeColor({}, 'sheetContentBackground');
  const primaryText = useThemeColor({}, 'primaryText');
  const secondaryText = useThemeColor({}, 'secondaryText');
  const tint = useThemeColor({}, 'tint');
  const red = useThemeColor({}, 'red');
  const theme = useThemeColor({}, 'theme');
  const { savedStops, selectedStop, selectStop, selectCurrentLocation, isSaved, toggleSaved } = usePlaces();
  const { granted, requestPermission } = useLocationContext();
  const [text, setText] = useState('');
  const search = useStopSearch(text);
  const nearby = useNearbyStops();
  const nearbyStops = nearby.data?.filter(({ id }) => !isSaved(id) && id !== selectedStop?.id) ?? [];

  const stopRow = (stop: StopGroup, detail?: string) => {
    // Only the stop itself is stored; a nearby result also carries its distance.
    const { id, name, lat, lon, lines } = stop;
    const saved = isSaved(id);
    const place = { id, name, lat, lon, lines };
    return (
      <SwipeAction
        key={id}
        icon={saved ? 'delete' : 'star'}
        label={saved ? 'Törlés' : 'Mentés'}
        color={saved ? red : theme}
        onAction={() => toggleSaved(place)}
      >
        <PlaceRow
          icon={saved ? 'star' : 'place'}
          name={name}
          lines={lines}
          detail={detail}
          selected={id === selectedStop?.id}
          onPress={() => {
            selectStop(place);
            router.back();
          }}
          saved={saved}
          onToggleSaved={() => toggleSaved(place)}
        />
      </SwipeAction>
    );
  };

  return (
    // The list has to be the root: the native sheet stretches it over anything placed above it.
    <ScrollView
      style={{ backgroundColor }}
      contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}
      stickyHeaderIndices={[0]}
      keyboardShouldPersistTaps='handled'
      keyboardDismissMode='on-drag'
      automaticallyAdjustKeyboardInsets
    >
      <View style={[styles.header, { backgroundColor }]}>
        <View style={[styles.search, { backgroundColor: contentBackground }]}>
          <MaterialIcons name='search' size={22} color={secondaryText} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder='Megálló keresése'
            placeholderTextColor={secondaryText}
            accessibilityLabel='Megálló keresése'
            autoCorrect={false}
            returnKeyType='search'
            style={[styles.input, { color: primaryText }]}
          />
          {search.isSearching && <ActivityIndicator color={tint} />}
          {text.length > 0 && (
            <Pressable
              onPress={() => setText('')}
              hitSlop={12}
              accessibilityRole='button'
              accessibilityLabel='Keresés törlése'
            >
              <MaterialIcons name='close' size={22} color={secondaryText} />
            </Pressable>
          )}
        </View>
      </View>
      {search.active ? (
        <>
          {search.isError && !search.isSearching && (
            <Text style={[styles.message, { color: red }]}>Nem sikerült a keresés.</Text>
          )}
          {!search.isError && !search.isSearching && search.stops?.length === 0 && (
            <Text style={[styles.message, { color: secondaryText }]}>Nincs ilyen nevű megálló.</Text>
          )}
          {search.stops?.map((stop) => stopRow(stop))}
        </>
      ) : (
        <>
          <PlaceRow
            icon='my-location'
            name='Jelenlegi hely'
            selected={!selectedStop}
            onPress={() => {
              selectCurrentLocation();
              router.back();
            }}
          />
          {selectedStop && !isSaved(selectedStop.id) && stopRow(selectedStop)}
          {savedStops.length === 0 && (
            <Text style={[styles.sectionTitle, { color: secondaryText }]}>Húzz balra egy megállót a mentéshez.</Text>
          )}
          {savedStops.length > 0 && (
            <Section title='Mentett megállók'>{savedStops.map((stop) => stopRow(stop))}</Section>
          )}
          {!granted && (
            <Section title='Közeli megállók'>
              <PlaceRow
                icon='location-off'
                name='Helymeghatározás engedélyezése'
                onPress={() => void requestPermission()}
              />
            </Section>
          )}
          {granted && nearbyStops.length > 0 && (
            <Section title='Közeli megállók'>
              {nearbyStops.map((stop) => stopRow(stop, formatDistance(stop.distance)))}
            </Section>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 24,
    paddingBottom: 6,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
    fontFamily: 'OpenSans',
  },
  content: {
    paddingHorizontal: 16,
    gap: 10,
  },
  section: {
    gap: 10,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 13,
  },
  message: {
    textAlign: 'center',
    marginTop: 20,
  },
});
