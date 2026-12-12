import { INTERSTITIAL_MIN_INTERVAL_MS } from './admobConfig';

export interface BannerGateInput {
  pro: boolean;
  adsReady: boolean;
}

export interface InterstitialGateInput {
  pro: boolean;
  adsReady: boolean;
  /** True while the user is still in their first cold-start session. */
  isFirstSession: boolean;
  lastShownAtMs: number | null;
  nowMs: number;
  minIntervalMs?: number;
}

/** Banners only for free users once the Mobile Ads SDK is ready. */
export function canShowBanner(input: BannerGateInput): boolean {
  return !input.pro && input.adsReady;
}

/**
 * Interstitials: free users only, never in the first session, at most once
 * per `minIntervalMs` (default 3 minutes).
 */
export function canShowInterstitial(input: InterstitialGateInput): boolean {
  if (input.pro || !input.adsReady || input.isFirstSession) return false;
  const gap = input.minIntervalMs ?? INTERSTITIAL_MIN_INTERVAL_MS;
  if (input.lastShownAtMs != null && input.nowMs - input.lastShownAtMs < gap) return false;
  return true;
}

/** After purchase / restore, ads must stop immediately. */
export function adsAllowedForEntitlement(pro: boolean): boolean {
  return !pro;
}
