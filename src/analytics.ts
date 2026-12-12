import { Platform } from 'react-native';

export type AnalyticsEvent =
  | 'onboarding_start'
  | 'onboarding_complete'
  | 'paywall_shown'
  | 'purchase_started'
  | 'purchase_completed'
  | 'purchase_restored';

type Params = Record<string, string | number | boolean | undefined>;

let ready = false;

/** Starts Firebase Analytics when the native module and GoogleService files are present. */
export function initAnalytics(): void {
  if (ready || Platform.OS === 'web') return;
  try {
    // Lazily require so Jest and web builds do not crash when native Firebase is absent.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const analytics = require('@react-native-firebase/analytics').default;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@react-native-firebase/app');
    void analytics().setAnalyticsCollectionEnabled(true);
    ready = true;
  } catch {
    ready = false;
    if (__DEV__) console.warn('Pondly: Firebase Analytics unavailable (add GoogleService-Info.plist / google-services.json).');
  }
}

export async function track(event: AnalyticsEvent, params: Params = {}): Promise<void> {
  if (!ready) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const analytics = require('@react-native-firebase/analytics').default;
    const cleaned: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) cleaned[k] = v;
    }
    await analytics().logEvent(event, cleaned);
  } catch {
    // Never break the app for analytics.
  }
}
