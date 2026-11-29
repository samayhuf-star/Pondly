// OneSignal push for hydration nudges, Circle nudges and occasional Pondly news.
// Consent is required before OneSignal sends or collects anything: the user opts
// in on the onboarding "Get reminders?" screen (or later in Settings). Default is off.
// If the app id is not set (empty or PENDING) every call is a safe no-op.
//
// Circle targeting: after consent, we OneSignal.login(circleToken) so the Circles
// API can send a push to that device by External ID = the per-device circle token.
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

/**
 * Bind this device to the Circles token so the server can target it with
 * include_aliases.external_id. Safe to call often; no-ops without consent or an id.
 */
export async function linkPushIdentity(externalId: string | undefined | null): Promise<void> {
  const token = (externalId ?? '').trim();
  if (!token) return;
  try {
    if (!(await getPushConsent())) return;
    if (!started) await initPush();
    if (!started) return;
    await OneSignal.login(token);
    OneSignal.User.addTags({ pondly_circle: '1' });
  } catch {
    // ignore
  }
}

export async function unlinkPushIdentity(): Promise<void> {
  if (!started) return;
  try { await OneSignal.logout(); } catch { /* ignore */ }
}
