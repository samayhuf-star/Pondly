// OneSignal remote push for optional "Tips and updates". Water reminders stay local (expo-notifications).
// Consent first: OneSignal starts in consent-required mode and sends or collects nothing until the user
// opts in (onboarding or Settings). The choice is stored on the device (state.pushTips). Default: off.
import { Platform } from 'react-native';
import { OneSignal } from 'react-native-onesignal';
import { ONESIGNAL_APP_ID } from './config';

let started = false;

/** Applies the saved choice. Safe to call repeatedly; does nothing without an App ID. */
export function applyPushConsent(given: boolean): void {
  if (Platform.OS !== 'ios' || !ONESIGNAL_APP_ID) return;
  try {
    if (!started) {
      OneSignal.setConsentRequired(true);
      OneSignal.initialize(ONESIGNAL_APP_ID);
      started = true;
    }
    OneSignal.setConsentGiven(given);
    if (given) OneSignal.Notifications.requestPermission(false).catch(() => {});
  } catch {
    // Push is optional; never block the app.
  }
}
