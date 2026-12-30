import * as Notifications from 'expo-notifications';
import { ONESIGNAL_APP_ID } from './config';

type OneSignalModule = typeof import('react-native-onesignal');

/**
 * Android version of push.ts (Metro picks this file on Android builds).
 *
 * - OneSignal is not started, and so is not contacted, until reminders are on and
 *   notifications are allowed.
 * - It is only told that reminders are on or off. Reminders are scheduled on the phone, so
 *   delivery does not need the wake hour, sleep hour or reminder count.
 */

/** Labels sent by 1.1.0 and older. Removed from OneSignal the next time the app connects. */
export const LEGACY_TAGS = ['wake_hour', 'sleep_hour', 'reminder_count'];

let started = false;
let oneSignalModule: OneSignalModule | null | undefined;
let queue: Promise<void> = Promise.resolve();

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

/** Does nothing on Android. setPushTags connects when reminders are on. */
export function initPush(): void {}

/** False makes reminders.ts ask through expo-notifications, so OneSignal is not needed to ask. */
export async function requestPushPermission(): Promise<boolean> {
  return false;
}

async function remindersOn(): Promise<void> {
  if (!ONESIGNAL_APP_ID || !(await Notifications.getPermissionsAsync()).granted) return;
  const mod = loadOneSignal();
  if (!mod) return;
  const { OneSignal } = mod;
  if (!started) {
    if (__DEV__) OneSignal.Debug.setLogLevel(mod.LogLevel.Verbose);
    OneSignal.initialize(ONESIGNAL_APP_ID);
    started = true;
  }
  OneSignal.User.pushSubscription.optIn();
  OneSignal.User.addTags({ reminders_on: 'true' });
  const tags = await OneSignal.User.getTags();
  const old = LEGACY_TAGS.filter((key) => key in tags);
  if (old.length) OneSignal.User.removeTags(old);
}

function remindersOff(): void {
  const mod = started ? loadOneSignal() : null;
  if (!mod) return; // Never connect just to say that reminders are off.
  mod.OneSignal.User.addTags({ reminders_on: 'false' });
  mod.OneSignal.User.pushSubscription.optOut();
}

/** Follows `reminders_on` only. Any other tag is dropped. */
export function setPushTags(tags: Record<string, string>): void {
  const on = tags.reminders_on;
  if (on !== 'true' && on !== 'false') return;
  queue = queue.then(() => (on === 'true' ? remindersOn() : remindersOff())).catch(() => {});
}

/** Test helper: same name as in push.ts. */
export function __resetPushNativeForTests(): void {
  oneSignalModule = undefined;
  started = false;
}
