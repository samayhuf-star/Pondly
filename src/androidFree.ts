import { Platform } from 'react-native';

/**
 * Android monetization model: FREE with AdMob ads by default.
 *  - Every Pro feature is unlocked on Android (no hard paywall) -> hasAllFeatures().
 *  - Ads are shown to everyone on Android (no purchase removes them for now) -> shouldShowAds().
 *  - No paywall anywhere on Android: onboarding goes straight into the app, no "Remove ads", no streak paywall.
 * iOS is unchanged: both flags below are false/identity there.
 */
export const ANDROID_FREE_WITH_ADS: boolean = Platform.OS === 'android';

/** True when all Pro features are available (always on Android, or an active iOS Pro entitlement). */
export function hasAllFeatures(proEntitlement: boolean): boolean {
  return ANDROID_FREE_WITH_ADS || proEntitlement;
}

/** Ads are shown unless the user owns an active Pro plan (any of the 4). Same rule on both platforms. */
export function shouldShowAds(proEntitlement: boolean): boolean {
  return !proEntitlement;
}

/**
 * Android is 100% free with ads for now: no Pro purchase, no "Remove ads" upsell, no paywall.
 * Always false (kept so iOS call sites are unchanged).
 */
export function showRemoveAds(_proEntitlement: boolean): boolean {
  return false;
}

/** True when paywalls / purchase UI must never be shown (Android). iOS keeps its paywall. */
export const ANDROID_NO_PAYWALL: boolean = ANDROID_FREE_WITH_ADS;

/** Store wording: the paywall copy is written for the App Store; say Google Play on Android. */
export function storeName(): string {
  return ANDROID_FREE_WITH_ADS ? 'Google account' : 'Apple ID';
}
