/**
 * Pondly AdMob IDs — single place to drop production values.
 *
 * Publisher: pub-1744216572388334
 *
 * Until real App / ad-unit IDs exist in the AdMob console for Pondly
 * (bundle / package `com.samay.pondly`), keep `USE_ADMOB_TEST_IDS = true`.
 * That serves Google's official demo units and sample App IDs.
 *
 * When Samay has real IDs:
 * 1. Fill every `REAL_*` field below (do not invent suffixes).
 * 2. Set `USE_ADMOB_TEST_IDS = false`.
 * 3. Mirror the REAL app IDs into the `react-native-google-mobile-ads`
 *    plugin block in `app.json` (`iosAppId` / `androidAppId`).
 */

export const ADMOB_PUBLISHER_ID = 'pub-1744216572388334';

/** Flip to false only after REAL_* IDs are filled from the AdMob console. */
export const USE_ADMOB_TEST_IDS = true;

/** Google sample App IDs (safe for development builds). */
export const TEST_ADMOB_APP_IDS = {
  ios: 'ca-app-pub-3940256099942544~1458002511',
  android: 'ca-app-pub-3940256099942544~3347511713',
} as const;

/**
 * REAL AdMob App IDs — replace TODO_* with values from AdMob → Apps → App settings.
 * Format: ca-app-pub-1744216572388334~##########
 */
export const REAL_ADMOB_APP_IDS = {
  ios: 'ca-app-pub-1744216572388334~TODO_IOS_APP_ID',
  android: 'ca-app-pub-1744216572388334~TODO_ANDROID_APP_ID',
} as const;

/** Google official demo ad units (same IDs on iOS and Android). */
export const TEST_AD_UNIT_IDS = {
  banner: 'ca-app-pub-3940256099942544/2435281174', // anchored adaptive banner
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
} as const;

/**
 * REAL ad unit IDs — replace TODO_* with AdMob → Ad units values.
 * Format: ca-app-pub-1744216572388334/##########
 */
export const REAL_AD_UNIT_IDS = {
  ios: {
    banner: 'ca-app-pub-1744216572388334/TODO_IOS_BANNER',
    interstitial: 'ca-app-pub-1744216572388334/TODO_IOS_INTERSTITIAL',
  },
  android: {
    banner: 'ca-app-pub-1744216572388334/TODO_ANDROID_BANNER',
    interstitial: 'ca-app-pub-1744216572388334/TODO_ANDROID_INTERSTITIAL',
  },
} as const;

export type AdPlatform = 'ios' | 'android';

export function admobAppId(platform: AdPlatform): string {
  return USE_ADMOB_TEST_IDS ? TEST_ADMOB_APP_IDS[platform] : REAL_ADMOB_APP_IDS[platform];
}

export function bannerUnitId(platform: AdPlatform): string {
  if (USE_ADMOB_TEST_IDS) return TEST_AD_UNIT_IDS.banner;
  return REAL_AD_UNIT_IDS[platform].banner;
}

export function interstitialUnitId(platform: AdPlatform): string {
  if (USE_ADMOB_TEST_IDS) return TEST_AD_UNIT_IDS.interstitial;
  return REAL_AD_UNIT_IDS[platform].interstitial;
}

/** Minimum gap between interstitials. */
export const INTERSTITIAL_MIN_INTERVAL_MS = 3 * 60 * 1000;
