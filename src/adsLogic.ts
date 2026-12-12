import {
  DEFAULT_FULLSCREEN_MAX_PER_SESSION,
  DEFAULT_FULLSCREEN_MIN_INTERVAL_MS,
  DEFAULT_POST_PAYWALL_SUPPRESS_MS,
} from './admobConfig';

export type FullscreenFormat = 'interstitial' | 'rewarded' | 'appOpen';

export interface AdsCaps {
  minIntervalMs: number;
  maxPerSession: number;
  postPaywallSuppressMs: number;
}

export const DEFAULT_ADS_CAPS: AdsCaps = {
  minIntervalMs: DEFAULT_FULLSCREEN_MIN_INTERVAL_MS,
  maxPerSession: DEFAULT_FULLSCREEN_MAX_PER_SESSION,
  postPaywallSuppressMs: DEFAULT_POST_PAYWALL_SUPPRESS_MS,
};

export interface CommonAdGate {
  /** Active StoreKit / Play subscriber — never show ads. */
  pro: boolean;
  adsReady: boolean;
  /** Still on the onboarding flow. */
  onboarding: boolean;
}

export type BannerGateInput = CommonAdGate;
export type NativeGateInput = CommonAdGate;

export interface FullscreenGateInput extends CommonAdGate {
  format: FullscreenFormat;
  /** Cold-start launch count === 1 (first install / first open). */
  isFirstLaunch: boolean;
  sessionFullscreenCount: number;
  lastFullscreenAtMs: number | null;
  /** Timestamp when paywall / purchase prompt was last shown or closed. */
  lastPaywallPromptAtMs: number | null;
  nowMs: number;
  caps?: AdsCaps;
}

/** After purchase / restore, ads must stop immediately. */
export function adsAllowedForEntitlement(pro: boolean): boolean {
  return !pro;
}

/** Pure check for the 24h rewarded Thirst Forecast unlock. */
export function isForecastUnlockActive(untilMs: number | null, nowMs = Date.now()): boolean {
  return untilMs != null && untilMs > nowMs;
}

export function canShowBanner(input: BannerGateInput): boolean {
  return !input.pro && input.adsReady && !input.onboarding;
}

export function canShowNative(input: NativeGateInput): boolean {
  return !input.pro && input.adsReady && !input.onboarding;
}

/**
 * Shared fullscreen gate: free users only, never during onboarding,
 * never right after a paywall/purchase prompt, 1 per 3 minutes,
 * max 3 per session. App-open also blocked on first launch.
 */
export function canShowFullscreen(input: FullscreenGateInput): boolean {
  if (input.pro || !input.adsReady || input.onboarding) return false;
  if (input.format === 'appOpen' && input.isFirstLaunch) return false;

  const caps = input.caps ?? DEFAULT_ADS_CAPS;
  if (input.sessionFullscreenCount >= caps.maxPerSession) return false;

  if (
    input.lastPaywallPromptAtMs != null
    && input.nowMs - input.lastPaywallPromptAtMs < caps.postPaywallSuppressMs
  ) {
    return false;
  }

  if (
    input.lastFullscreenAtMs != null
    && input.nowMs - input.lastFullscreenAtMs < caps.minIntervalMs
  ) {
    return false;
  }

  return true;
}

/** @deprecated Prefer canShowFullscreen({ format: 'interstitial', ... }) */
export function canShowInterstitial(
  input: Omit<FullscreenGateInput, 'format'> & { isFirstSession?: boolean },
): boolean {
  return canShowFullscreen({
    ...input,
    format: 'interstitial',
    isFirstLaunch: input.isFirstLaunch ?? !!input.isFirstSession,
  });
}
