import { Platform } from 'react-native';
import { OneSignal, LogLevel } from 'react-native-onesignal';
import { ONESIGNAL_APP_ID } from './config';

let started = false;

/** Starts OneSignal push. Uses the public app id from config / EAS. */
export function initPush(): void {
  if (started || Platform.OS === 'web' || !ONESIGNAL_APP_ID) return;
  if (__DEV__) OneSignal.Debug.setLogLevel(LogLevel.Verbose);
  OneSignal.initialize(ONESIGNAL_APP_ID);
  started = true;
}

/** Ask for notification permission via OneSignal (needed for push + local reminder sync). */
export async function requestPushPermission(): Promise<boolean> {
  if (!started) return false;
  try {
    return await OneSignal.Notifications.requestPermission(true);
  } catch {
    return false;
  }
}

/** Tags for targeting, for example reminders_on. Never personal data. */
export function setPushTags(tags: Record<string, string>): void {
  if (!started) return;
  OneSignal.User.addTags(tags);
}
