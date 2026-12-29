import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import type { LiveActivity, LiveActivityFactory } from 'expo-widgets';
import { Platform } from 'react-native';

import { areActivitiesEnabled } from '../modules/live-activity-status';
import { Departure, TripDeparture } from '../types/departures.type';
import type { DepartureActivityProps } from '../widgets/DepartureActivity';
import { BkkService } from './bkk.service';
import { cancelDepartureReminder, scheduleDepartureReminder } from './departureReminder.service';
import { createPreviewActivityFactory } from './previewActivity';

const STORAGE_KEY = '@indulasch/liveActivity';

/** Opens the details screen for this trip and stop when the Live Activity is tapped. */
function activityUrl(tripId: string, stopId: string) {
  return `indulasch://details?departureTripId=${encodeURIComponent(tripId)}&departureStopId=${encodeURIComponent(stopId)}`;
}

/** What we need to keep refreshing an activity after the app restarts. */
export type StoredActivity = {
  activityId: string;
  tripId: string;
  stopId: string;
  props: DepartureActivityProps;
  /** Snapshot used when opening details from the Live Activity outside the nearby list. */
  departure: Departure;
};

type ActivityFactory = Pick<LiveActivityFactory<DepartureActivityProps>, 'start' | 'getInstances'>;

let factory: ActivityFactory | null | undefined;
const bkkService = new BkkService();

/** PR previews run in Expo Go, where the feature is simulated. Never true in a build of the app. */
const isPreview = Platform.OS === 'ios' && isRunningInExpoGo();

/**
 * Loads expo-widgets lazily, so app launch does not pay for it. The native module is checked first:
 * it is missing on Android and in Expo Go, and a module that throws while loading is reported as a
 * fatal error by Metro even inside a try/catch.
 */
function getFactory() {
  if (factory !== undefined) return factory;
  if (isPreview) return (factory = createPreviewActivityFactory());
  if (Platform.OS !== 'ios' || !requireOptionalNativeModule('ExpoWidgets')) return (factory = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    factory = require('../widgets/DepartureActivity').default as ActivityFactory;
  } catch (e) {
    console.warn('Live Activities unavailable', e);
    factory = null;
  }
  return factory;
}

export function isLiveActivityAvailable() {
  return isPreview || (areActivitiesEnabled() && getFactory() !== null);
}

function formatTime(ms: number) {
  const date = new Date(ms);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function timerPlaceholder(remainingMs: number) {
  if (remainingMs < 10 * 60 * 1000) return '0:00';
  if (remainingMs < 60 * 60 * 1000) return '00:00';
  if (remainingMs < 10 * 60 * 60 * 1000) return '0:00:00';
  return '00:00:00';
}

/** Applies a departure time (seconds) to the props and stamps the refresh time. */
function withDepartureTime(
  props: Omit<
    DepartureActivityProps,
    | 'timerStart'
    | 'departureAt'
    | 'timerPlaceholder'
    | 'departureTimeText'
    | 'updatedAt'
    | 'updatedAtText'
    | 'isDelayed'
  >,
  departure: Pick<TripDeparture, 'predicted' | 'isDelayed'>,
  now: number
): DepartureActivityProps {
  const departureAt = departure.predicted * 1000;
  return {
    ...props,
    timerStart: Math.min(now, departureAt),
    departureAt,
    timerPlaceholder: timerPlaceholder(departureAt - now),
    departureTimeText: formatTime(departureAt),
    updatedAt: now,
    updatedAtText: formatTime(now),
    isDelayed: departure.isDelayed,
  };
}

/** Amber "frissítve" after three minutes without a refresh (ActivityKit `isStale`). */
function staleDate(props: DepartureActivityProps) {
  return new Date(props.updatedAt + 3 * 60 * 1000);
}

export function buildProps(departure: Departure, now = Date.now()): DepartureActivityProps {
  const { style } = departure;
  return withDepartureTime(
    {
      routeText: style.icon.text,
      routeColor: '#' + style.color,
      routeTextColor: '#' + style.icon.textColor,
      routeIsBox: style.icon.type === 'BOX',
      headsign: departure.headsign,
      stopName: departure.stopName,
    },
    departure,
    now
  );
}

export function propsWithTripDeparture(props: DepartureActivityProps, departure: TripDeparture) {
  return withDepartureTime(props, departure, departure.fetchedAt);
}

function departureTextFromPredicted(predictedSeconds: number) {
  const minutes = Math.floor((predictedSeconds * 1000 - Date.now()) / 60000);
  return minutes < 1 ? 'azonnal indul' : `${minutes} perc`;
}

export function departureWithTripTimes(departure: Departure, trip: TripDeparture): Departure {
  return {
    ...departure,
    scheduled: trip.scheduled,
    predicted: trip.predicted,
    isDelayed: trip.isDelayed,
    departureText: departureTextFromPredicted(trip.predicted),
  };
}

/** Rebuilds a Departure from widget props when older stored state has no snapshot. */
function buildDepartureFallback(stored: Omit<StoredActivity, 'departure'> & { departure?: Departure }): Departure {
  const predicted = Math.floor(stored.props.departureAt / 1000);
  return {
    type: '',
    style: {
      color: stored.props.routeColor.replace(/^#/, ''),
      icon: {
        type: stored.props.routeIsBox ? 'BOX' : 'CIRCLE',
        text: stored.props.routeText,
        textColor: stored.props.routeTextColor.replace(/^#/, ''),
      },
      vehicleIcon: { name: 'bus' },
    },
    headsign: stored.props.headsign,
    scheduled: predicted,
    predicted,
    alert: undefined,
    isDelayed: stored.props.isDelayed,
    departureText: departureTextFromPredicted(predicted),
    tripId: stored.tripId,
    stopId: stored.stopId,
    stopName: stored.props.stopName,
  };
}

function normalizeStored(raw: Omit<StoredActivity, 'departure'> & { departure?: Departure }): StoredActivity {
  return {
    ...raw,
    departure: raw.departure ?? buildDepartureFallback(raw),
  };
}

export async function loadStoredActivity(): Promise<StoredActivity | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? normalizeStored(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

async function saveStored(stored: StoredActivity | null) {
  try {
    if (stored) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    else await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Error saving Live Activity state:', e);
  }
}

async function endQuietly(activity: LiveActivity<DepartureActivityProps>) {
  try {
    await activity.end('immediate');
  } catch (e) {
    console.warn('Ending Live Activity failed', e);
  }
}

/** The single running activity, if the system still shows it. */
function findInstance(activityId: string) {
  return getFactory()
    ?.getInstances()
    .find((instance) => instance.getId() === activityId);
}

/**
 * Finds the activity left running by a previous app session. Ends any others, so there is at most one.
 * Returns null (and forgets the stored state) when nothing usable is running.
 */
export async function restoreActivity(): Promise<StoredActivity | null> {
  const instances = getFactory()?.getInstances() ?? [];
  const stored = await loadStoredActivity();
  const keep = stored ? instances.find((instance) => instance.getId() === stored.activityId) : undefined;

  await Promise.all(instances.filter((instance) => instance !== keep).map(endQuietly));

  if (!keep || !stored) {
    if (stored) await saveStored(null);
    await cancelDepartureReminder();
    return null;
  }

  if (Date.now() >= stored.props.departureAt) {
    await endQuietly(keep);
    await saveStored(null);
    await cancelDepartureReminder();
    return null;
  }

  try {
    await keep.update(stored.props, staleDate(stored.props));
    await scheduleDepartureReminder(stored.props);
    return stored;
  } catch (e) {
    console.warn('Refreshing Live Activity staleDate failed', e);
    return stored;
  }
}

/** Starts an activity for the departure, replacing whatever was running. */
export async function startActivity(departure: Departure): Promise<StoredActivity> {
  const activityFactory = getFactory();
  if (!activityFactory) throw new Error('Live Activities are not supported');

  await Promise.all(activityFactory.getInstances().map(endQuietly));

  const props = buildProps(departure);
  if (Date.now() >= props.departureAt) {
    throw new Error('Departure already passed');
  }

  const activity = activityFactory.start(props, activityUrl(departure.tripId, departure.stopId), staleDate(props));
  const stored: StoredActivity = {
    activityId: activity.getId(),
    tripId: departure.tripId,
    stopId: departure.stopId,
    props,
    departure,
  };
  await saveStored(stored);
  await scheduleDepartureReminder(props);
  return stored;
}

/**
 * Pushes new content to the running activity.
 * Returns false when the activity is gone (e.g. the user swiped it away), and forgets it.
 */
export async function updateActivity(
  stored: StoredActivity,
  props: DepartureActivityProps,
  departure = stored.departure
): Promise<boolean> {
  const activity = findInstance(stored.activityId);
  if (!activity) {
    await saveStored(null);
    await cancelDepartureReminder();
    return false;
  }
  await activity.update(props, staleDate(props));
  await saveStored({ ...stored, props, departure });
  await scheduleDepartureReminder(props);
  return true;
}

/** Ends the activity, if it is still running, and forgets it. */
export async function endActivity(stored: StoredActivity) {
  const activity = findInstance(stored.activityId);
  if (activity) await endQuietly(activity);
  await saveStored(null);
  await cancelDepartureReminder();
}

export type RefreshStoredActivityResult = {
  stored: StoredActivity | null;
  /** True when BKK data changed the activity content. */
  didFetch: boolean;
};

/** Reloads trip data for the stored activity and pushes it to the Live Activity. */
export async function refreshStoredActivity(): Promise<RefreshStoredActivityResult> {
  if (Platform.OS !== 'ios') return { stored: null, didFetch: false };

  const stored = await loadStoredActivity();
  if (!stored) return { stored: null, didFetch: false };

  if (!findInstance(stored.activityId)) {
    await saveStored(null);
    await cancelDepartureReminder();
    return { stored: null, didFetch: false };
  }

  if (Date.now() >= stored.props.departureAt) {
    await endActivity(stored);
    return { stored: null, didFetch: true };
  }

  try {
    const tripDeparture = await bkkService.getTripDeparture(stored.tripId, stored.stopId);
    if (!tripDeparture) {
      await endActivity(stored);
      return { stored: null, didFetch: true };
    }

    const props = propsWithTripDeparture(stored.props, tripDeparture);
    if (Date.now() >= props.departureAt) {
      await endActivity(stored);
      return { stored: null, didFetch: true };
    }

    const departure = departureWithTripTimes(stored.departure, tripDeparture);
    const stillRunning = await updateActivity(stored, props, departure);
    return {
      stored: stillRunning ? { ...stored, props, departure } : null,
      didFetch: true,
    };
  } catch (e) {
    console.warn('Live Activity refresh failed', e);
    return { stored, didFetch: false };
  }
}
