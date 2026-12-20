import { Platform } from 'react-native';

/**
 * Android ships free: every Pro feature is unlocked and there is no paywall / IAP UI.
 * Revenue on Android comes from AdMob only, so this flag unlocks FEATURES only and
 * must never be used to hide ads. Ad gating keeps using the real store entitlement
 * (always false on Android because purchases are never initialised there).
 * iOS is unchanged: this is false on iOS.
 */
export const ANDROID_FREE_WITH_ADS: boolean = Platform.OS === 'android';

/** True when all Pro features are available (Android free build, or an active iOS Pro entitlement). */
export function hasAllFeatures(proEntitlement: boolean): boolean {
  return ANDROID_FREE_WITH_ADS || proEntitlement;
}
