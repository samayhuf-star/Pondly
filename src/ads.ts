import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import { type AdFormat, type AdPlatform } from './admobConfig';
import {
  canShowFullscreen,
  DEFAULT_ADS_CAPS,
  type AdsCaps,
} from './adsLogic';
import { loadAdsRemoteConfig, unitFromSnapshot, type AdsRemoteSnapshot } from './adsRemoteConfig';
import { grantForecastUnlock, isForecastUnlockActive, readForecastUnlockUntil } from './adsUnlock';
import { onProChange } from './purchases';

const LAUNCH_COUNT_KEY = 'pondly.ads.launchCount';
const LAST_FULLSCREEN_KEY = 'pondly.ads.lastFullscreenAt';

let adsReady = false;
let nonPersonalized = true;
let isFirstLaunch = true;
let onboarding = true;
let proUser = false;
let forecastUnlockUntil: number | null = null;
let lastFullscreenAtMs: number | null = null;
let lastPaywallPromptAtMs: number | null = null;
let sessionFullscreenCount = 0;
let caps: AdsCaps = { ...DEFAULT_ADS_CAPS };
let remoteSnap: AdsRemoteSnapshot = { overrides: {}, caps: { ...DEFAULT_ADS_CAPS } };
let initialized = false;
let fullscreenBusy = false;
let appStateSub: { remove: () => void } | null = null;

const readyListeners = new Set<(ready: boolean) => void>();
const unlockListeners = new Set<(until: number | null) => void>();

function platform(): AdPlatform {
  return Platform.OS === 'ios' ? 'ios' : 'android';
}

function notifyReady() {
  readyListeners.forEach((cb) => cb(adsReady));
}

function notifyUnlock() {
  unlockListeners.forEach((cb) => cb(forecastUnlockUntil));
}

function unitId(format: AdFormat): string {
  return unitFromSnapshot(format, platform(), remoteSnap);
}

function gateBase() {
  return { pro: proUser, adsReady, onboarding };
}

function fullscreenGate(format: 'interstitial' | 'rewarded' | 'appOpen') {
  return canShowFullscreen({
    ...gateBase(),
    format,
    isFirstLaunch,
    sessionFullscreenCount,
    lastFullscreenAtMs,
    lastPaywallPromptAtMs,
    nowMs: Date.now(),
    caps,
  });
}

async function persistFullscreen(at = Date.now()): Promise<void> {
  lastFullscreenAtMs = at;
  sessionFullscreenCount += 1;
  try {
    await AsyncStorage.setItem(LAST_FULLSCREEN_KEY, String(at));
  } catch {
    // ignore
  }
}

async function loadPersisted(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(LAUNCH_COUNT_KEY);
    const count = raw ? Number(raw) : 0;
    const next = (Number.isFinite(count) ? count : 0) + 1;
    isFirstLaunch = next <= 1;
    await AsyncStorage.setItem(LAUNCH_COUNT_KEY, String(next));
  } catch {
    isFirstLaunch = true;
  }
  try {
    const raw = await AsyncStorage.getItem(LAST_FULLSCREEN_KEY);
    lastFullscreenAtMs = raw ? Number(raw) : null;
    if (lastFullscreenAtMs != null && !Number.isFinite(lastFullscreenAtMs)) lastFullscreenAtMs = null;
  } catch {
    lastFullscreenAtMs = null;
  }
  forecastUnlockUntil = await readForecastUnlockUntil();
  notifyUnlock();
}

async function requestAttIfNeeded(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  try {
    const Tracking = await import('expo-tracking-transparency');
    const { status } = await Tracking.getTrackingPermissionsAsync();
    if (status === Tracking.PermissionStatus.UNDETERMINED) {
      await Tracking.requestTrackingPermissionsAsync();
    }
  } catch {
    // ATT optional when native module missing.
  }
}

async function gatherConsentAndInit(): Promise<{ ready: boolean; npa: boolean }> {
  const mobileAds = (await import('react-native-google-mobile-ads')).default;
  const { AdsConsent, AdsConsentStatus } = await import('react-native-google-mobile-ads');

  let npa = true;
  try {
    const info = await AdsConsent.gatherConsent();
    if (info.status === AdsConsentStatus.NOT_REQUIRED) npa = false;
    else if (info.status === AdsConsentStatus.OBTAINED) {
      try {
        const choices = await AdsConsent.getUserChoices();
        npa = !choices.selectPersonalisedAds;
      } catch {
        npa = true;
      }
    } else npa = true;
    if (!info.canRequestAds) return { ready: false, npa: true };
  } catch {
    npa = true;
  }

  await mobileAds().setRequestConfiguration({
    tagForChildDirectedTreatment: false,
    tagForUnderAgeOfConsent: false,
  });
  await mobileAds().initialize();
  return { ready: true, npa };
}

function onAppState(next: AppStateStatus) {
  if (next === 'active') void maybeShowAppOpen();
}

export function getAdsReady(): boolean {
  return adsReady;
}

export function getRequestNonPersonalizedAdsOnly(): boolean {
  return nonPersonalized;
}

export function onAdsReady(cb: (ready: boolean) => void): () => void {
  readyListeners.add(cb);
  cb(adsReady);
  return () => { readyListeners.delete(cb); };
}

export function onForecastUnlockChange(cb: (until: number | null) => void): () => void {
  unlockListeners.add(cb);
  cb(forecastUnlockUntil);
  return () => { unlockListeners.delete(cb); };
}

export function hasForecastAdUnlock(nowMs = Date.now()): boolean {
  return isForecastUnlockActive(forecastUnlockUntil, nowMs);
}

export function currentBannerUnitId(): string {
  return unitId('banner');
}

export function currentNativeUnitId(): string {
  return unitId('native');
}

export function currentInterstitialUnitId(): string {
  return unitId('interstitial');
}

export function currentRewardedUnitId(): string {
  return unitId('rewarded');
}

export function currentAppOpenUnitId(): string {
  return unitId('appOpen');
}

/** Call when onboarding visibility changes so ads never fire mid-flow. */
export function setAdsOnboarding(active: boolean): void {
  onboarding = active;
}

/** Call when opening or closing a paywall / purchase prompt. */
export function markPaywallPrompt(at = Date.now()): void {
  lastPaywallPromptAtMs = at;
}

/**
 * ATT → UMP → Mobile Ads init → Remote Config. Safe once at launch.
 */
export function initAds(): void {
  if (initialized || Platform.OS === 'web') return;
  initialized = true;
  onProChange((pro) => { proUser = pro; });
  sessionFullscreenCount = 0;

  void (async () => {
    await loadPersisted();
    await requestAttIfNeeded();
    try {
      const { ready, npa } = await gatherConsentAndInit();
      nonPersonalized = npa;
      remoteSnap = await loadAdsRemoteConfig(platform());
      caps = remoteSnap.caps;
      adsReady = ready;
      notifyReady();
      if (!appStateSub) {
        appStateSub = AppState.addEventListener('change', onAppState);
      }
      // Soft delay so the first frame / post-onboarding paywall can mark suppress first.
      setTimeout(() => { void maybeShowAppOpen(); }, 2500);
    } catch (e) {
      if (__DEV__) console.warn('Pondly: AdMob init failed', e);
      adsReady = false;
      notifyReady();
    }
  })();
}

async function showLoadedFullscreen(
  format: 'interstitial' | 'rewarded' | 'appOpen',
  show: () => Promise<void>,
): Promise<boolean> {
  if (!fullscreenGate(format) || fullscreenBusy) return false;
  fullscreenBusy = true;
  try {
    if (!fullscreenGate(format)) return false;
    await show();
    await persistFullscreen();
    return true;
  } catch {
    return false;
  } finally {
    fullscreenBusy = false;
  }
}

/** After daily-goal celebration dismisses. */
export async function maybeShowGoalInterstitial(): Promise<boolean> {
  if (Platform.OS === 'web' || !fullscreenGate('interstitial')) return false;
  try {
    const { InterstitialAd, AdEventType } = await import('react-native-google-mobile-ads');
    const interstitial = InterstitialAd.createForAdRequest(unitId('interstitial'), {
      requestNonPersonalizedAdsOnly: nonPersonalized,
    });
    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        unsubs.forEach((u) => u());
        resolve(ok);
      };
      const unsubs = [
        interstitial.addAdEventListener(AdEventType.LOADED, () => {
          void showLoadedFullscreen('interstitial', () => interstitial.show()).then(finish);
        }),
        interstitial.addAdEventListener(AdEventType.ERROR, () => finish(false)),
      ];
      interstitial.load();
      setTimeout(() => finish(false), 12_000);
    });
  } catch {
    return false;
  }
}

/** App-open on resume / after init — never first launch. */
export async function maybeShowAppOpen(): Promise<boolean> {
  if (Platform.OS === 'web' || !fullscreenGate('appOpen')) return false;
  try {
    const { AppOpenAd, AdEventType } = await import('react-native-google-mobile-ads');
    const ad = AppOpenAd.createForAdRequest(unitId('appOpen'), {
      requestNonPersonalizedAdsOnly: nonPersonalized,
    });
    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        unsubs.forEach((u) => u());
        resolve(ok);
      };
      const unsubs = [
        ad.addAdEventListener(AdEventType.LOADED, () => {
          void showLoadedFullscreen('appOpen', () => ad.show()).then(finish);
        }),
        ad.addAdEventListener(AdEventType.ERROR, () => finish(false)),
      ];
      ad.load();
      setTimeout(() => finish(false), 12_000);
    });
  } catch {
    return false;
  }
}

/**
 * Opt-in rewarded: unlock Thirst Forecast for 24 hours.
 * Returns 'granted' | 'cancelled' | 'blocked' | 'failed'.
 */
export async function showRewardedForecastUnlock(): Promise<'granted' | 'cancelled' | 'blocked' | 'failed'> {
  if (proUser) return 'granted';
  if (Platform.OS === 'web' || !fullscreenGate('rewarded')) return 'blocked';
  try {
    const { RewardedAd, RewardedAdEventType, AdEventType } = await import('react-native-google-mobile-ads');
    const rewarded = RewardedAd.createForAdRequest(unitId('rewarded'), {
      requestNonPersonalizedAdsOnly: nonPersonalized,
    });
    return await new Promise((resolve) => {
      let settled = false;
      let earned = false;
      const finish = (result: 'granted' | 'cancelled' | 'blocked' | 'failed') => {
        if (settled) return;
        settled = true;
        unsubs.forEach((u) => u());
        resolve(result);
      };
      const unsubs = [
        rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
          if (!fullscreenGate('rewarded')) {
            finish('blocked');
            return;
          }
          fullscreenBusy = true;
          void rewarded.show().then(() => persistFullscreen()).catch(() => {
            fullscreenBusy = false;
            finish('failed');
          });
        }),
        rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; }),
        rewarded.addAdEventListener(AdEventType.CLOSED, () => {
          fullscreenBusy = false;
          if (earned) {
            void grantForecastUnlock().then((until) => {
              forecastUnlockUntil = until;
              notifyUnlock();
              finish('granted');
            });
          } else finish('cancelled');
        }),
        rewarded.addAdEventListener(AdEventType.ERROR, () => {
          fullscreenBusy = false;
          finish('failed');
        }),
      ];
      rewarded.load();
      setTimeout(() => finish('failed'), 15_000);
    });
  } catch {
    fullscreenBusy = false;
    return 'failed';
  }
}

export const __adsTest = {
  getState: () => ({
    adsReady,
    isFirstLaunch,
    onboarding,
    lastFullscreenAtMs,
    lastPaywallPromptAtMs,
    sessionFullscreenCount,
    proUser,
    nonPersonalized,
    caps,
    forecastUnlockUntil,
  }),
  setState: (partial: Partial<{
    adsReady: boolean;
    isFirstLaunch: boolean;
    onboarding: boolean;
    lastFullscreenAtMs: number | null;
    lastPaywallPromptAtMs: number | null;
    sessionFullscreenCount: number;
    proUser: boolean;
    nonPersonalized: boolean;
    caps: AdsCaps;
    forecastUnlockUntil: number | null;
  }>) => {
    if (partial.adsReady != null) adsReady = partial.adsReady;
    if (partial.isFirstLaunch != null) isFirstLaunch = partial.isFirstLaunch;
    if (partial.onboarding != null) onboarding = partial.onboarding;
    if (partial.lastFullscreenAtMs !== undefined) lastFullscreenAtMs = partial.lastFullscreenAtMs;
    if (partial.lastPaywallPromptAtMs !== undefined) lastPaywallPromptAtMs = partial.lastPaywallPromptAtMs;
    if (partial.sessionFullscreenCount != null) sessionFullscreenCount = partial.sessionFullscreenCount;
    if (partial.proUser != null) proUser = partial.proUser;
    if (partial.nonPersonalized != null) nonPersonalized = partial.nonPersonalized;
    if (partial.caps) caps = partial.caps;
    if (partial.forecastUnlockUntil !== undefined) forecastUnlockUntil = partial.forecastUnlockUntil;
  },
};
