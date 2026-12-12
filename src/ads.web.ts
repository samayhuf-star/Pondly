/** Web stub — AdMob is native-only. */

export function getAdsReady(): boolean { return false; }
export function getRequestNonPersonalizedAdsOnly(): boolean { return true; }
export function onAdsReady(cb: (ready: boolean) => void): () => void { cb(false); return () => {}; }
export function currentBannerUnitId(): string { return ''; }
export function currentInterstitialUnitId(): string { return ''; }
export function initAds(): void {}
export async function maybeShowGoalInterstitial(): Promise<boolean> { return false; }
export const __adsTest = {
  getState: () => ({ adsReady: false, isFirstSession: true, lastInterstitialAt: null as number | null, proUser: false, nonPersonalized: true }),
  setState: (_partial: Partial<{ adsReady: boolean; isFirstSession: boolean; lastInterstitialAt: number | null; proUser: boolean; nonPersonalized: boolean }>) => {},
};
