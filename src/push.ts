// OneSignal push for hydration nudges and occasional Pondly news. Consent is required before
// OneSignal sends or collects anything: the user opts in on the onboarding "Get reminders?" screen
// (or later in Settings), and the choice is stored locally. Default is off. If the app id is not
// set for this build (empty or PENDING) every call is a safe no-op.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OneSignal } from 'react-native-onesignal';

const CONSENT_KEY = 'pondly.push.consent.v1';
let started = false;

function appId(): string {
  const id = (process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID ?? '').trim();
  return id && id.toUpperCase() !== 'PENDING' ? id : '';
}

export async function initPush(): Promise<void> {
  const id = appId();
  if (started || !id) return;
  try {
    OneSignal.setConsentRequired(true);
    OneSignal.initialize(id);
    started = true;
    if ((await AsyncStorage.getItem(CONSENT_KEY)) === '1') OneSignal.setConsentGiven(true);
  } catch {
    // Push is optional: never block the app.
  }
}

export async function getPushConsent(): Promise<boolean> {
  try { return (await AsyncStorage.getItem(CONSENT_KEY)) === '1'; } catch { return false; }
}

/** Records the user's choice. Only when they said yes is consent released and iOS permission requested. */
export async function setPushConsent(given: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(CONSENT_KEY, given ? '1' : '0');
    if (!started) await initPush();
    if (!started) return;
    OneSignal.setConsentGiven(given);
    if (given) await OneSignal.Notifications.requestPermission(true);
  } catch {
    // ignore
  }
}
