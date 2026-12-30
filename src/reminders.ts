import * as Notifications from 'expo-notifications';
import { Log, dailyReminderCount, reminderTimes } from './logic/hydration';
import { GENTLE_REMINDER_LINES } from './logic/patternReminders';
import { requestPushPermission, setPushTags } from './push';

export { dailyReminderCount } from './logic/hydration';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function enableReminders(wakeHour: number, sleepHour: number, goalMl: number, log?: Log): Promise<boolean> {
  // Prefer OneSignal permission so push + local stay in sync; fall back to Expo Notifications.
  const onesignalOk = await requestPushPermission();
  const perm = onesignalOk ? { granted: true } : await Notifications.requestPermissionsAsync();
  if (!perm.granted && !onesignalOk) return false;
  await scheduleReminders(wakeHour, sleepHour, goalMl, log);
  // Android (push.android.ts) uses only reminders_on, and connects to OneSignal here.
  setPushTags({ reminders_on: 'true', wake_hour: String(wakeHour), sleep_hour: String(sleepHour) });
  return true;
}

export async function scheduleReminders(wakeHour: number, sleepHour: number, _goalMl: number, _log?: Log): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const count = dailyReminderCount(wakeHour, sleepHour);
  const times = reminderTimes(wakeHour, sleepHour, count);
  const jobs = times.map((time, index) => ({
    hour: time.hour,
    minute: time.minute,
    body: GENTLE_REMINDER_LINES[index % GENTLE_REMINDER_LINES.length],
  }));
  await Promise.all(
    jobs.map((job) =>
      Notifications.scheduleNotificationAsync({
        content: { title: 'Pondly', body: job.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: job.hour, minute: job.minute },
      }),
    ),
  );
  setPushTags({ reminders_on: 'true', reminder_count: String(count) });
}

export async function disableReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  setPushTags({ reminders_on: 'false' });
}
