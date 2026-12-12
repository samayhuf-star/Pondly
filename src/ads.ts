import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { bannerUnitId, interstitialUnitId, type AdPlatform } from './admobConfig';
import { canShowInterstitial } from './adsLogic';
import { onProChange } from './purchases';

const SESSION_KEY = 'pondly.ads.launchCount';
const LAST_INTERSTITIAL_KEY = 'pondly.ads.lastInterstitialAt';

let adsReady = false;
let nonPersonalized = true;
let isFirstSession = true;
let lastInterstitialAt: number | null = null;
let proUser = false;
let interstitialLoading = false;
let initialized = false;

const readyListeners = new Set<(ready: boolean) => void>();

function platform(): AdPlatform {
  return Platform.OS === 'ios' ? 'ios' : 'android';
}

function notifyReady() {
  readyListeners.forEach((cb) => cb(adsReady));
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

export function currentBannerUnitId(): string {
  return bannerUnitId(platform());
}

export function currentInterstitialUnitId(): string {
  return interstitialUnitId(platform());
}

async function loadSessionState(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    const count = raw ? Number(raw) : 0;
    const next = (Number.isFinite(count) ? count : 0) + 1;
    isFirstSession = next <= 1;
    await AsyncStorage.setItem(SESSION_KEY, String(next));
  } catch {
    isFirstSession = true;
  }
  try {
    const raw = await AsyncStorage.getItem(LAST_INTERSTITIAL_KEY);
    lastInterstitialAt = raw ? Number(raw) : null;
    if (lastInterstitialAt != null && !Number.isFinite(lastInterstitialAt)) lastInterstitialAt = null;
  } catch {
    lastInterstitialAt = null;
  }
}

async function markInterstitialShown(at = Date.now()): Promise<void> {
  lastInterstitialAt = at;
  try {
    await AsyncStorage.setItem(LAST_INTERSTITIAL_KEY, String(at));
  } catch {
    // ignore persistence failures
  }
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
    // ATT optional if native module missing (Expo Go / web).
  }
}

async function gatherConsentAndInit(): Promise<{ ready: boolean; npa: boolean }> {
  const mobileAds = (await import('react-native-google-mobile-ads')).default;
  const { AdsConsent, AdsConsentStatus } = await import('react-native-google-mobile-ads');

  let npa = true;
  try {
    const info = await AdsConsent.gatherConsent();
    // Personalized only when consent obtained (or not required) and purpose allows.
    if (info.status === AdsConsentStatus.NOT_REQUIRED) {
      npa = false;
    } else if (info.status === AdsConsentStatus.OBTAINED) {
      try {
        const choices = await AdsConsent.getUserChoices();
        // Personalized only when the user explicitly allowed personalised ads.
        npa = !choices.selectPersonalisedAds;
      } catch {
        npa = true;
      }
    } else {
      npa = true;
    }
    if (!info.canRequestAds) {
      return { ready: false, npa: true };
    }
  } catch {
    // If UMP fails (e.g. no AdMob app configured yet), still init with NPA.
    npa = true;
  }

  await mobileAds().setRequestConfiguration({
    tagForChildDirectedTreatment: false,
    tagForUnderAgeOfConsent: false,
  });
  await mobileAds().initialize();
  return { ready: true, npa };
}

/**
 * ATT → UMP consent → Mobile Ads SDK init. Safe to call once at launch.
 * No-ops on web; failures leave ads disabled.
 */
export function initAds(): void {
  if (initialized || Platform.OS === 'web') return;
  initialized = true;
  onProChange((pro) => { proUser = pro; });

  void (async () => {
    await loadSessionState();
    await requestAttIfNeeded();
    try {
      const { ready, npa } = await gatherConsentAndInit();
      nonPersonalized = npa;
      adsReady = ready;
      notifyReady();
    } catch (e) {
      if (__DEV__) console.warn('Pondly: AdMob init failed', e);
      adsReady = false;
      notifyReady();
    }
  })();
}

/**
 * After the daily-goal celebration dismisses — show an interstitial when gated.
 */
export async function maybeShowGoalInterstitial(): Promise<boolean> {
  if (proUser || Platform.OS === 'web') return false;
  if (!canShowInterstitial({
    pro: proUser,
    adsReady,
    isFirstSession,
    lastShownAtMs: lastInterstitialAt,
    nowMs: Date.now(),
  })) return false;
  if (interstitialLoading) return false;
  interstitialLoading = true;
  try {
    const { InterstitialAd, AdEventType } = await import('react-native-google-mobile-ads');
    const unitId = currentInterstitialUnitId();
    const interstitial = InterstitialAd.createForAdRequest(unitId, {
      requestNonPersonalizedAdsOnly: nonPersonalized,
    });
    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (shown: boolean) => {
        if (settled) return;
        settled = true;
        loadedSub();
        closedSub();
        errorSub();
        interstitialLoading = false;
        resolve(shown);
      };
      const loadedSub = interstitial.addAdEventListener(AdEventType.LOADED, () => {
        // Re-check gate in case user purchased while loading.
        if (proUser || !canShowInterstitial({
          pro: proUser,
          adsReady,
          isFirstSession,
          lastShownAtMs: lastInterstitialAt,
          nowMs: Date.now(),
        })) {
          finish(false);
          return;
        }
        void interstitial.show().then(() => {
          void markInterstitialShown();
        }).catch(() => finish(false));
      });
      const closedSub = interstitial.addAdEventListener(AdEventType.CLOSED, () => finish(true));
      const errorSub = interstitial.addAdEventListener(AdEventType.ERROR, () => finish(false));
      interstitial.load();
      // Safety timeout so a hung load cannot block forever.
      setTimeout(() => finish(false), 12_000);
    });
  } catch {
    interstitialLoading = false;
    return false;
  }
}

/** Test helpers (not used in production UI). */
export const __adsTest = {
  getState: () => ({ adsReady, isFirstSession, lastInterstitialAt, proUser, nonPersonalized }),
  setState: (partial: Partial<{ adsReady: boolean; isFirstSession: boolean; lastInterstitialAt: number | null; proUser: boolean; nonPersonalized: boolean }>) => {
    if (partial.adsReady != null) adsReady = partial.adsReady;
    if (partial.isFirstSession != null) isFirstSession = partial.isFirstSession;
    if (partial.lastInterstitialAt !== undefined) lastInterstitialAt = partial.lastInterstitialAt;
    if (partial.proUser != null) proUser = partial.proUser;
    if (partial.nonPersonalized != null) nonPersonalized = partial.nonPersonalized;
  },
};
