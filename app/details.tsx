import { MaterialIcons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { Content } from '../components/Content';
import { LiveActivityButton } from '../components/departures/LiveActivityButton';
import { Route } from '../components/departures/Route';
import { StopToDestination } from '../components/departures/StopToDestination';
import { TimeText } from '../components/departures/TimeText';
import { useLocationContext } from '../components/LocationContext';
import { usePlaces } from '../components/PlaceContext';
import { Text, useThemeColor } from '../components/Themed';
import { VehicleMap } from '../components/VehicleMap';
import { useDepartures } from '../network/useDepartures';
import { useTripDetails } from '../network/useTripDetails';
import { BkkService } from '../services/bkk.service';
import { departureWithTripTimes, loadStoredActivity } from '../services/liveActivity.service';
import { Departure } from '../types/departures.type';

const bkkService = new BkkService();

function paramValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default function Details() {
  const textColor = useThemeColor({}, 'primaryText');
  const tint = useThemeColor({}, 'tint');
  const backgroundColor = useThemeColor({}, 'screenBackground');
  const router = useRouter();
  const params = useLocalSearchParams();
  const tripId = paramValue(params.departureTripId);
  const stopId = paramValue(params.departureStopId);
  const { ready: locationReady, granted, location } = useLocationContext();
  const { selectedStop } = usePlaces();
  const departures = useDepartures();
  const tripDetails = useTripDetails(tripId);

  const fromList = useMemo(() => {
    if (!tripId) return undefined;
    // One trip can be listed at several nearby stops, so the stop is matched too when it is known.
    return departures.data?.departures.find((d) => d.tripId === tripId && (!stopId || d.stopId === stopId));
  }, [tripId, stopId, departures.data?.departures]);

  // undefined = still resolving; null = gone → list
  const [selectedDeparture, setSelectedDeparture] = useState<Departure | null | undefined>(undefined);

  useEffect(() => {
    if (!tripId) {
      setSelectedDeparture(null);
      return;
    }

    if (fromList) {
      setSelectedDeparture(fromList);
      return;
    }

    if (!selectedStop && !locationReady) return;

    const canQueryList = !!selectedStop || (granted && !!location);
    const listSettled = !canQueryList || departures.isFetched || !!departures.error;
    if (!listSettled) return;

    let cancelled = false;
    void (async () => {
      const stored = await loadStoredActivity();
      if (cancelled) return;

      if (stored?.tripId !== tripId || (stopId && stored.stopId !== stopId)) {
        setSelectedDeparture(null);
        return;
      }

      try {
        const trip = await bkkService.getTripDeparture(stored.tripId, stored.stopId);
        if (cancelled) return;
        if (!trip) {
          setSelectedDeparture(null);
          return;
        }
        setSelectedDeparture(departureWithTripTimes(stored.departure, trip));
      } catch {
        if (!cancelled) setSelectedDeparture(stored.departure);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    tripId,
    stopId,
    fromList,
    selectedStop,
    locationReady,
    granted,
    location,
    departures.isFetched,
    departures.error,
  ]);

  useEffect(() => {
    if (selectedDeparture === null) {
      router.replace('/');
    }
  }, [selectedDeparture, router]);

  if (!selectedDeparture) {
    return (
      <>
        <Stack.Screen
          options={{
            headerShown: true,
            title: 'Részletek',
            headerTintColor: tint,
            headerTitleStyle: { color: textColor },
            headerBackTitle: 'Vissza',
          }}
        />
        <View style={[styles.loading, { backgroundColor }]}>
          <ActivityIndicator color={tint} />
        </View>
      </>
    );
  }

  const { style, isDelayed, headsign, stopName, alert, departureText } = selectedDeparture;
  const vehicle = tripDetails.data?.entry?.vehicle;
  const vehicleLocation = vehicle?.location;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Részletek',
          headerLargeTitleEnabled: true,
          headerTintColor: tint,
          headerTitleStyle: { color: textColor },
          headerLargeTitleStyle: { color: textColor },
          headerBackTitle: 'Vissza',
          headerRight: () => <LiveActivityButton departure={selectedDeparture} />,
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior='automatic'
        style={[styles.scroll, { backgroundColor }]}
        contentContainerStyle={styles.contentContainer}
      >
        <Content>
          <View style={styles.horizontal}>
            <Route style={style} />
            <TimeText isDelayed={isDelayed} departureText={departureText} />
          </View>
          <StopToDestination stopName={stopName} headsign={headsign} />
          {!!alert && alert.length > 0 && (
            <View style={styles.alertsContainer}>
              <View style={styles.alertsTitleContainer}>
                <MaterialIcons name='error' size={20} color='orange' />
                <Text style={styles.alertsTitle}>Figyelmeztetések</Text>
              </View>
              {alert.map((a, i) => (
                <Text key={i}>{a}</Text>
              ))}
            </View>
          )}
        </Content>
        {vehicleLocation && (
          <Content style={{ height: 300 }}>
            <VehicleMap
              vehiclePosition={{ latitude: vehicleLocation.lat, longitude: vehicleLocation.lon }}
              vehicle={{ style, alert }}
            />
          </Content>
        )}
        {vehicle && (
          <Content>
            <View style={styles.horizontal}>
              <Text>{vehicle.label}</Text>
              <MaterialIcons
                name={vehicle.wheelchairAccessible ? 'accessible' : 'not-accessible'}
                size={25}
                color={textColor}
              />
            </View>
          </Content>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 24,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertsContainer: {
    gap: 5,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  alertsTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  alertsTitle: {
    color: 'orange',
  },
});
