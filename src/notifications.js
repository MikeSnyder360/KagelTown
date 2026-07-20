import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { LEVELS } from './data/program';

const CHANNEL_ID = 'session-reminders';

/**
 * Hours between the reminders on a given day. The program is "twice daily"
 * without saying when, so the app picks a spacing rather than asking for a
 * second time — one stepper is enough UI for something set once, and eight
 * hours puts a 9am first reminder at 5pm.
 */
const SPACING_HOURS = 8;

export function isSupported() {
  // Web support is partial and needs a service worker + VAPID setup that a
  // local-only reminder doesn't warrant.
  return Platform.OS !== 'web';
}

/**
 * Where HIIT skips its programmed rest days, this fires every day — the pelvic
 * floor program is a daily habit with no rest days at all. What varies is how
 * *many* reminders a day, which comes from the level's daily target.
 */
export function reminderTimes({ reminderHour, reminderMinute, level }) {
  const count = LEVELS[level]?.dailyTarget ?? 1;
  return Array.from({ length: count }, (_, i) => {
    const total = (reminderHour * 60 + reminderMinute + i * SPACING_HOURS * 60) % (24 * 60);
    return { hour: Math.floor(total / 60), minute: total % 60, index: i, count };
  });
}

export function configureHandler() {
  if (!isSupported()) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Session reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });
}

/**
 * Returns true if we hold permission. Only prompts when we don't already have
 * an answer — re-asking after a denial does nothing on iOS anyway.
 */
export async function ensurePermission() {
  if (!isSupported()) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}

function contentFor({ index, count }, level) {
  const label = LEVELS[level]?.label ?? level;
  return {
    title: count > 1 ? `Pelvic floor: ${index + 1} of ${count}` : 'Pelvic floor session',
    // Deliberately vague on the lock screen. The notification body is the one
    // part of this app other people read over your shoulder.
    body: `${label} routine — about five minutes.`,
  };
}

/**
 * Cancels everything we've scheduled and lays down a fresh daily reminder for
 * each session in the level's target. Cancel-then-reschedule keeps this
 * idempotent, so it's safe to call on every settings change without
 * accumulating duplicates.
 *
 * This app schedules nothing else, so cancelling all is safe.
 *
 * Note these fire whether or not you've already trained — a scheduled local
 * notification can't consult history at delivery time without a background
 * task, which isn't worth it for a reminder you can dismiss.
 */
export async function syncReminders(settings) {
  if (!isSupported()) return { scheduled: 0, permission: false };

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.reminderEnabled) return { scheduled: 0, permission: true };

    const granted = await ensurePermission();
    if (!granted) return { scheduled: 0, permission: false };

    await ensureChannel();

    const times = reminderTimes(settings);
    for (const time of times) {
      await Notifications.scheduleNotificationAsync({
        content: { ...contentFor(time, settings.level), data: { slot: time.index } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: time.hour,
          minute: time.minute,
          channelId: CHANNEL_ID,
        },
      });
    }

    return { scheduled: times.length, permission: true };
  } catch (err) {
    console.warn('[notifications] could not sync reminders', err);
    return { scheduled: 0, permission: false, error: true };
  }
}

/** Used by the UI to show what's actually queued, rather than what we assume. */
export async function scheduledCount() {
  if (!isSupported()) return 0;
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    return all.length;
  } catch {
    return 0;
  }
}

export function formatTime(hour, minute) {
  const suffix = hour < 12 ? 'AM' : 'PM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${String(minute).padStart(2, '0')} ${suffix}`;
}
