/** Web stub — AdMob is native-only. */

export function getAdsReady(): boolean { return false; }
export function getRequestNonPersonalizedAdsOnly(): boolean { return true; }
export function onAdsReady(cb: (ready: boolean) => void): () => void { cb(false); return () => {}; }
export function onForecastUnlockChange(cb: (until: number | null) => void): () => void { cb(null); return () => {}; }
export function hasForecastAdUnlock(): boolean { return false; }
export function currentBannerUnitId(): string { return ''; }
export function currentNativeUnitId(): string { return ''; }
export function currentInterstitialUnitId(): string { return ''; }
export function currentRewardedUnitId(): string { return ''; }
export function currentAppOpenUnitId(): string { return ''; }
export function setAdsOnboarding(_active: boolean): void {}
export function markPaywallPrompt(_at?: number): void {}
export function initAds(): void {}
export async function maybeShowGoalInterstitial(): Promise<boolean> { return false; }
export async function maybeShowAppOpen(): Promise<boolean> { return false; }
export async function showRewardedForecastUnlock(): Promise<'granted' | 'cancelled' | 'blocked' | 'failed'> { return 'blocked'; }
export const __adsTest = {
  getState: () => ({
    adsReady: false,
    isFirstLaunch: true,
    onboarding: true,
    lastFullscreenAtMs: null as number | null,
    lastPaywallPromptAtMs: null as number | null,
    sessionFullscreenCount: 0,
    proUser: false,
    nonPersonalized: true,
    caps: { minIntervalMs: 180_000, maxPerSession: 3, postPaywallSuppressMs: 90_000 },
    forecastUnlockUntil: null as number | null,
  }),
  setState: (_partial: Record<string, unknown>) => {},
};
