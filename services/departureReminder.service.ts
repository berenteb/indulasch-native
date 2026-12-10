import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DepartureActivityProps } from '../widgets/DepartureActivity';

const REMINDER_ID = 'indulasch-departure-reminder';
/** Fire the audible reminder this long before the predicted departure. */
const REMIND_BEFORE_MS = 60 * 1000;

let handlerConfigured = false;

/** Show alerts even while the app is open (e.g. user is on another screen). */
export function configureDepartureReminderHandler() {
  if (handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('departures', {
      name: 'Indulások',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/** Cancels any pending one-minute-before reminder. */
export async function cancelDepartureReminder() {
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
  } catch {
    // Nothing scheduled, or notifications unavailable.
  }
}

/**
 * Schedules a local notification for one minute before departure.
 * Replaces any previous reminder. No-ops when permission is denied or the time has already passed.
 */
export async function scheduleDepartureReminder(props: DepartureActivityProps) {
  configureDepartureReminderHandler();
  await cancelDepartureReminder();

  const fireAt = props.departureAt - REMIND_BEFORE_MS;
  if (fireAt <= Date.now()) return;

  const granted = await ensurePermission();
  if (!granted) return;

  try {
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: {
        title: `${props.routeText} · ${props.headsign}`,
        body: `1 percen belül indul · ${props.stopName}`,
        sound: true,
        ...(Platform.OS === 'android' ? { channelId: 'departures' } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(fireAt),
      },
    });
  } catch (e) {
    console.warn('Scheduling departure reminder failed', e);
  }
}
