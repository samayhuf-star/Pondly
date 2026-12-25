import { Platform } from 'react-native';
import { ONESIGNAL_APP_ID } from './config';

type OneSignalModule = typeof import('react-native-onesignal');

let started = false;
let oneSignalModule: OneSignalModule | null | undefined;

/** Load OneSignal only when needed so a missing native module cannot abort launch. */
function loadOneSignal(): OneSignalModule | null {
  if (oneSignalModule !== undefined) return oneSignalModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    oneSignalModule = require('react-native-onesignal') as OneSignalModule;
  } catch {
    oneSignalModule = null;
  }
  return oneSignalModule;
}

/** Starts OneSignal push. Uses the public app id from config / EAS. */
export function initPush(): void {
  if (started || Platform.OS === 'web' || !ONESIGNAL_APP_ID) return;
  const mod = loadOneSignal();
  if (!mod) return;
  try {
    if (__DEV__) mod.OneSignal.Debug.setLogLevel(mod.LogLevel.Verbose);
    mod.OneSignal.initialize(ONESIGNAL_APP_ID);
    started = true;
  } catch {
    started = false;
  }
}

/** Ask for notification permission via OneSignal (needed for push + local reminder sync). */
export async function requestPushPermission(): Promise<boolean> {
  if (!started) return false;
  const mod = loadOneSignal();
  if (!mod) return false;
  try {
    return await mod.OneSignal.Notifications.requestPermission(true);
  } catch {
    return false;
  }
}

/** Tags for targeting, for example reminders_on. Never personal data. */
export function setPushTags(tags: Record<string, string>): void {
  if (!started) return;
  const mod = loadOneSignal();
  if (!mod) return;
  try {
    mod.OneSignal.User.addTags(tags);
  } catch {
    // Push tags are best-effort.
  }
}

/** Test helper: drop the cached native module so a later require can be retried. */
export function __resetPushNativeForTests(): void {
  oneSignalModule = undefined;
  started = false;
}
