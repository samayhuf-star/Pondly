import {
  DEFAULT_FULLSCREEN_MAX_PER_SESSION,
  DEFAULT_FULLSCREEN_MIN_INTERVAL_MS,
  DEFAULT_POST_PAYWALL_SUPPRESS_MS,
  RC_KEYS,
  remoteConfigDefaults,
  resolveUnitId,
  type AdFormat,
  type AdPlatform,
} from './admobConfig';
import type { AdsCaps } from './adsLogic';

export interface AdsRemoteSnapshot {
  overrides: Partial<Record<string, string>>;
  caps: AdsCaps;
}

export function capsFromValues(values: {
  minIntervalMs?: number;
  maxPerSession?: number;
  postPaywallSuppressMs?: number;
}): AdsCaps {
  const minIntervalMs = Number.isFinite(values.minIntervalMs) && (values.minIntervalMs as number) > 0
    ? Math.floor(values.minIntervalMs as number)
    : DEFAULT_FULLSCREEN_MIN_INTERVAL_MS;
  const maxPerSession = Number.isFinite(values.maxPerSession) && (values.maxPerSession as number) > 0
    ? Math.floor(values.maxPerSession as number)
    : DEFAULT_FULLSCREEN_MAX_PER_SESSION;
  const postPaywallSuppressMs = Number.isFinite(values.postPaywallSuppressMs) && (values.postPaywallSuppressMs as number) >= 0
    ? Math.floor(values.postPaywallSuppressMs as number)
    : DEFAULT_POST_PAYWALL_SUPPRESS_MS;
  return { minIntervalMs, maxPerSession, postPaywallSuppressMs };
}

export function unitFromSnapshot(format: AdFormat, platform: AdPlatform, snap: AdsRemoteSnapshot): string {
  return resolveUnitId(format, platform, snap.overrides);
}

/**
 * Loads Firebase Remote Config when available. Always returns code defaults
 * as fallback (including when Firebase / Android config is missing).
 */
export async function loadAdsRemoteConfig(platform: AdPlatform): Promise<AdsRemoteSnapshot> {
  const defaults = remoteConfigDefaults(platform);
  const fallback: AdsRemoteSnapshot = {
    overrides: {},
    caps: capsFromValues({
      minIntervalMs: DEFAULT_FULLSCREEN_MIN_INTERVAL_MS,
      maxPerSession: DEFAULT_FULLSCREEN_MAX_PER_SESSION,
      postPaywallSuppressMs: DEFAULT_POST_PAYWALL_SUPPRESS_MS,
    }),
  };

  try {
    const { getRemoteConfig, fetchAndActivate, getValue } = await import('@react-native-firebase/remote-config');
    const rc = getRemoteConfig();
    rc.defaultConfig = defaults;
    rc.settings = {
      minimumFetchIntervalMillis: __DEV__ ? 0 : 3_600_000,
      fetchTimeoutMillis: 10_000,
    };
    try {
      await fetchAndActivate(rc);
    } catch {
      // Use defaults / last-activated values.
    }

    const overrides: Partial<Record<string, string>> = {};
    const unitKeys = [
      RC_KEYS.bannerIos, RC_KEYS.bannerAndroid,
      RC_KEYS.interstitialIos, RC_KEYS.interstitialAndroid,
      RC_KEYS.rewardedIos, RC_KEYS.rewardedAndroid,
      RC_KEYS.nativeIos, RC_KEYS.nativeAndroid,
      RC_KEYS.appOpenIos, RC_KEYS.appOpenAndroid,
    ];
    for (const key of unitKeys) {
      const v = getValue(rc, key).asString().trim();
      if (v) overrides[key] = v;
    }

    return {
      overrides,
      caps: capsFromValues({
        minIntervalMs: getValue(rc, RC_KEYS.fullscreenMinIntervalMs).asNumber(),
        maxPerSession: getValue(rc, RC_KEYS.fullscreenMaxPerSession).asNumber(),
        postPaywallSuppressMs: getValue(rc, RC_KEYS.postPaywallSuppressMs).asNumber(),
      }),
    };
  } catch {
    return fallback;
  }
}
