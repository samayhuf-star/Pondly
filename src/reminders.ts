import * as Notifications from 'expo-notifications';
import { Log, reminderCountFor, reminderTimes } from './logic/hydration';
import { GENTLE_REMINDER_LINES, patternNudges } from './logic/patternReminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function enableReminders(wakeHour: number, sleepHour: number, goalMl: number, log?: Log): Promise<boolean> {
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  await scheduleReminders(wakeHour, sleepHour, goalMl, log);
  return true;
}

export async function scheduleReminders(wakeHour: number, sleepHour: number, goalMl: number, log?: Log): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const times = reminderTimes(wakeHour, sleepHour, reminderCountFor(goalMl));
  const taken = new Set(times.map((time) => time.hour * 60 + time.minute));
  const extras = (log ? patternNudges({ log, wakeHour, sleepHour }) : []).filter((nudge) => {
    const minute = nudge.hour * 60 + nudge.minute;
    for (const existing of taken) {
      const gap = Math.abs(existing - minute);
      if (Math.min(gap, 1440 - gap) < 20) return false;
    }
    return true;
  });
  const jobs = [
    ...times.map((time, index) => ({ hour: time.hour, minute: time.minute, body: GENTLE_REMINDER_LINES[index % GENTLE_REMINDER_LINES.length] })),
    ...extras.map((nudge) => ({ hour: nudge.hour, minute: nudge.minute, body: nudge.body })),
  ];
  await Promise.all(
    jobs.map((job) =>
      Notifications.scheduleNotificationAsync({
        content: { title: 'Pondly', body: job.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: job.hour, minute: job.minute },
      }),
    ),
  );
}

export async function disableReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
