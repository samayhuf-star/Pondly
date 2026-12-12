/**
 * Pondly AdMob — publisher pub-1744216572388334
 *
 * Real App + banner + interstitial IDs are live.
 * Rewarded / native / app-open still use Google's official TEST units
 * until Samay drops production unit IDs (search "TEST — replace with real").
 *
 * Unit IDs and fullscreen caps can be overridden via Firebase Remote Config
 * (see RC_KEYS); code defaults always win as fallback.
 */

export const ADMOB_PUBLISHER_ID = 'pub-1744216572388334';

export type AdPlatform = 'ios' | 'android';
export type AdFormat = 'banner' | 'interstitial' | 'rewarded' | 'native' | 'appOpen';

/** Production App IDs — mirrored in app.json plugin `iosAppId` / `androidAppId`. */
export const REAL_ADMOB_APP_IDS = {
  ios: 'ca-app-pub-1744216572388334~8007518222',
  android: 'ca-app-pub-1744216572388334~4130310402',
} as const;

/** Production ad units (banner + interstitial). */
export const REAL_AD_UNIT_IDS = {
  ios: {
    banner: 'ca-app-pub-1744216572388334/3037941770',
    interstitial: 'ca-app-pub-1744216572388334/5381354880',
  },
  android: {
    banner: 'ca-app-pub-1744216572388334/1504147066',
    interstitial: 'ca-app-pub-1744216572388334/8755951122',
  },
} as const;

/**
 * TEST — replace with real.
 * Google official demo units (platform-specific, from Google Mobile Ads TestIds).
 */
export const TEST_AD_UNIT_IDS = {
  rewarded: {
    ios: 'ca-app-pub-3940256099942544/1712485313',
    android: 'ca-app-pub-3940256099942544/5224354917',
  },
  native: {
    ios: 'ca-app-pub-3940256099942544/3986624511',
    android: 'ca-app-pub-3940256099942544/2247696110',
  },
  appOpen: {
    ios: 'ca-app-pub-3940256099942544/5575463023',
    android: 'ca-app-pub-3940256099942544/9257395921',
  },
} as const;

/** Code defaults for fullscreen pacing (overridable via Remote Config). */
export const DEFAULT_FULLSCREEN_MIN_INTERVAL_MS = 3 * 60 * 1000;
export const DEFAULT_FULLSCREEN_MAX_PER_SESSION = 3;
/** Block interstitial / app-open this long after a paywall or purchase prompt. */
export const DEFAULT_POST_PAYWALL_SUPPRESS_MS = 90 * 1000;
/** Rewarded unlock duration for Thirst Forecast. */
export const FORECAST_REWARD_UNLOCK_MS = 24 * 60 * 60 * 1000;

/** Firebase Remote Config parameter keys. */
export const RC_KEYS = {
  bannerIos: 'ads_unit_banner_ios',
  bannerAndroid: 'ads_unit_banner_android',
  interstitialIos: 'ads_unit_interstitial_ios',
  interstitialAndroid: 'ads_unit_interstitial_android',
  rewardedIos: 'ads_unit_rewarded_ios',
  rewardedAndroid: 'ads_unit_rewarded_android',
  nativeIos: 'ads_unit_native_ios',
  nativeAndroid: 'ads_unit_native_android',
  appOpenIos: 'ads_unit_app_open_ios',
  appOpenAndroid: 'ads_unit_app_open_android',
  fullscreenMinIntervalMs: 'ads_fullscreen_min_interval_ms',
  fullscreenMaxPerSession: 'ads_fullscreen_max_per_session',
  postPaywallSuppressMs: 'ads_post_paywall_suppress_ms',
} as const;

export function defaultUnitId(format: AdFormat, platform: AdPlatform): string {
  if (format === 'banner') return REAL_AD_UNIT_IDS[platform].banner;
  if (format === 'interstitial') return REAL_AD_UNIT_IDS[platform].interstitial;
  // TEST — replace with real
  if (format === 'rewarded') return TEST_AD_UNIT_IDS.rewarded[platform];
  if (format === 'native') return TEST_AD_UNIT_IDS.native[platform];
  return TEST_AD_UNIT_IDS.appOpen[platform];
}

export function rcKeyForUnit(format: AdFormat, platform: AdPlatform): string {
  const map: Record<AdFormat, { ios: string; android: string }> = {
    banner: { ios: RC_KEYS.bannerIos, android: RC_KEYS.bannerAndroid },
    interstitial: { ios: RC_KEYS.interstitialIos, android: RC_KEYS.interstitialAndroid },
    rewarded: { ios: RC_KEYS.rewardedIos, android: RC_KEYS.rewardedAndroid },
    native: { ios: RC_KEYS.nativeIos, android: RC_KEYS.nativeAndroid },
    appOpen: { ios: RC_KEYS.appOpenIos, android: RC_KEYS.appOpenAndroid },
  };
  return map[format][platform];
}

/** Remote Config defaults object (string / number values as RC requires). */
export function remoteConfigDefaults(_platform: AdPlatform): Record<string, string | number> {
  return {
    [RC_KEYS.bannerIos]: REAL_AD_UNIT_IDS.ios.banner,
    [RC_KEYS.bannerAndroid]: REAL_AD_UNIT_IDS.android.banner,
    [RC_KEYS.interstitialIos]: REAL_AD_UNIT_IDS.ios.interstitial,
    [RC_KEYS.interstitialAndroid]: REAL_AD_UNIT_IDS.android.interstitial,
    // TEST — replace with real
    [RC_KEYS.rewardedIos]: TEST_AD_UNIT_IDS.rewarded.ios,
    [RC_KEYS.rewardedAndroid]: TEST_AD_UNIT_IDS.rewarded.android,
    [RC_KEYS.nativeIos]: TEST_AD_UNIT_IDS.native.ios,
    [RC_KEYS.nativeAndroid]: TEST_AD_UNIT_IDS.native.android,
    [RC_KEYS.appOpenIos]: TEST_AD_UNIT_IDS.appOpen.ios,
    [RC_KEYS.appOpenAndroid]: TEST_AD_UNIT_IDS.appOpen.android,
    [RC_KEYS.fullscreenMinIntervalMs]: DEFAULT_FULLSCREEN_MIN_INTERVAL_MS,
    [RC_KEYS.fullscreenMaxPerSession]: DEFAULT_FULLSCREEN_MAX_PER_SESSION,
    [RC_KEYS.postPaywallSuppressMs]: DEFAULT_POST_PAYWALL_SUPPRESS_MS,
  };
}

export function resolveUnitId(
  format: AdFormat,
  platform: AdPlatform,
  overrides: Partial<Record<string, string>> = {},
): string {
  const key = rcKeyForUnit(format, platform);
  const fromRc = overrides[key]?.trim();
  if (fromRc && fromRc.startsWith('ca-app-pub-')) return fromRc;
  return defaultUnitId(format, platform);
}
