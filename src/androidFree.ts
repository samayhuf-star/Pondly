import { Platform } from 'react-native';

/**
 * Android monetization model: FREE with AdMob ads by default.
 *  - Every Pro feature is unlocked on Android (no hard paywall) -> hasAllFeatures().
 *  - Ads are shown until the user buys any Pro plan (Weekly / Monthly / Annual / Lifetime) -> shouldShowAds().
 *  - "Remove ads" (Settings, header pill above the banner, onboarding paywall) opens the Pro paywall.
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

/** Android-only "Remove ads" entry point is visible while ads are still showing. */
export function showRemoveAds(proEntitlement: boolean): boolean {
  return ANDROID_FREE_WITH_ADS && shouldShowAds(proEntitlement);
}

/** Store wording: the paywall copy is written for the App Store; say Google Play on Android. */
export function storeName(): string {
  return ANDROID_FREE_WITH_ADS ? 'Google account' : 'Apple ID';
}
