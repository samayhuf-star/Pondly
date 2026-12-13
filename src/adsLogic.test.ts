import {
  adsAllowedForEntitlement,
  canShowBanner,
  canShowFullscreen,
  canShowInterstitial,
  canShowNative,
  DEFAULT_ADS_CAPS,
  isForecastUnlockActive,
} from './adsLogic';
import {
  ADMOB_PUBLISHER_ID,
  DEFAULT_FULLSCREEN_MAX_PER_SESSION,
  DEFAULT_FULLSCREEN_MIN_INTERVAL_MS,
  REAL_AD_UNIT_IDS,
  REAL_ADMOB_APP_IDS,
  RC_KEYS,
  TEST_AD_UNIT_IDS,
  productionDefaultUnitId,
  resolveUnitId,
} from './admobConfig';
import { capsFromValues } from './adsRemoteConfig';

const readyFree = { pro: false, adsReady: true, onboarding: false };

describe('ad entitlement gating', () => {
  it('never shows ads to Pro subscribers', () => {
    expect(adsAllowedForEntitlement(true)).toBe(false);
    expect(canShowBanner({ ...readyFree, pro: true })).toBe(false);
    expect(canShowNative({ ...readyFree, pro: true })).toBe(false);
    expect(canShowFullscreen({
      ...readyFree, pro: true, format: 'interstitial', isFirstLaunch: false,
      sessionFullscreenCount: 0, lastFullscreenAtMs: null, lastPaywallPromptAtMs: null, nowMs: 1e6,
    })).toBe(false);
  });

  it('hides banner and native during onboarding', () => {
    expect(canShowBanner({ ...readyFree, onboarding: true })).toBe(false);
    expect(canShowNative({ ...readyFree, onboarding: true })).toBe(false);
  });

  it('shows banner and native for free ready users', () => {
    expect(canShowBanner(readyFree)).toBe(true);
    expect(canShowNative(readyFree)).toBe(true);
  });
});

describe('fullscreen caps', () => {
  const base = {
    ...readyFree,
    format: 'interstitial' as const,
    isFirstLaunch: false,
    sessionFullscreenCount: 0,
    lastFullscreenAtMs: null as number | null,
    lastPaywallPromptAtMs: null as number | null,
    nowMs: 1_000_000,
  };

  it('blocks fullscreen during onboarding', () => {
    expect(canShowFullscreen({ ...base, onboarding: true })).toBe(false);
  });

  it('blocks app-open on first launch but allows interstitial', () => {
    expect(canShowFullscreen({ ...base, format: 'appOpen', isFirstLaunch: true })).toBe(false);
    expect(canShowFullscreen({ ...base, format: 'interstitial', isFirstLaunch: true })).toBe(true);
  });

  it('enforces 1 per 3 minutes across fullscreen formats', () => {
    expect(canShowFullscreen({
      ...base,
      lastFullscreenAtMs: base.nowMs - DEFAULT_FULLSCREEN_MIN_INTERVAL_MS + 1,
    })).toBe(false);
    expect(canShowFullscreen({
      ...base,
      lastFullscreenAtMs: base.nowMs - DEFAULT_FULLSCREEN_MIN_INTERVAL_MS,
    })).toBe(true);
  });

  it('enforces max 3 fullscreen ads per session', () => {
    expect(canShowFullscreen({
      ...base,
      sessionFullscreenCount: DEFAULT_FULLSCREEN_MAX_PER_SESSION,
    })).toBe(false);
    expect(canShowFullscreen({
      ...base,
      sessionFullscreenCount: DEFAULT_FULLSCREEN_MAX_PER_SESSION - 1,
    })).toBe(true);
  });

  it('suppresses fullscreen right after a paywall or purchase prompt', () => {
    expect(canShowFullscreen({
      ...base,
      lastPaywallPromptAtMs: base.nowMs - 1_000,
    })).toBe(false);
    expect(canShowFullscreen({
      ...base,
      lastPaywallPromptAtMs: base.nowMs - DEFAULT_ADS_CAPS.postPaywallSuppressMs,
    })).toBe(true);
  });

  it('keeps canShowInterstitial as a thin wrapper', () => {
    expect(canShowInterstitial({ ...base, isFirstSession: false })).toBe(true);
  });
});

describe('rewarded forecast unlock', () => {
  it('expires after 24h window', () => {
    const now = Date.parse('2026-12-12T12:00:00Z');
    expect(isForecastUnlockActive(now + 1, now)).toBe(true);
    expect(isForecastUnlockActive(now - 1, now)).toBe(false);
    expect(isForecastUnlockActive(null, now)).toBe(false);
  });
});

describe('admob IDs and remote overrides', () => {
  it('ships real rewarded/native/app-open on both iOS and Android', () => {
    expect(ADMOB_PUBLISHER_ID).toBe('pub-1744216572388334');
    expect(REAL_ADMOB_APP_IDS.ios).toBe('ca-app-pub-1744216572388334~8007518222');
    expect(REAL_ADMOB_APP_IDS.android).toBe('ca-app-pub-1744216572388334~4130310402');
    expect(REAL_AD_UNIT_IDS.ios.rewarded).toBe('ca-app-pub-1744216572388334/8309228569');
    expect(REAL_AD_UNIT_IDS.ios.native).toBe('ca-app-pub-1744216572388334/2949090670');
    expect(REAL_AD_UNIT_IDS.ios.appOpen).toBe('ca-app-pub-1744216572388334/5157993601');
    expect(REAL_AD_UNIT_IDS.android.rewarded).toBe('ca-app-pub-1744216572388334/4036483629');
    expect(REAL_AD_UNIT_IDS.android.native).toBe('ca-app-pub-1744216572388334/7784156947');
    expect(REAL_AD_UNIT_IDS.android.appOpen).toBe('ca-app-pub-1744216572388334/4561555244');
    expect(productionDefaultUnitId('banner', 'ios')).toBe(REAL_AD_UNIT_IDS.ios.banner);
    expect(productionDefaultUnitId('interstitial', 'android')).toBe(REAL_AD_UNIT_IDS.android.interstitial);
    expect(productionDefaultUnitId('rewarded', 'ios')).toBe(REAL_AD_UNIT_IDS.ios.rewarded);
    expect(productionDefaultUnitId('native', 'ios')).toBe(REAL_AD_UNIT_IDS.ios.native);
    expect(productionDefaultUnitId('appOpen', 'ios')).toBe(REAL_AD_UNIT_IDS.ios.appOpen);
    expect(productionDefaultUnitId('rewarded', 'android')).toBe(REAL_AD_UNIT_IDS.android.rewarded);
    expect(productionDefaultUnitId('native', 'android')).toBe(REAL_AD_UNIT_IDS.android.native);
    expect(productionDefaultUnitId('appOpen', 'android')).toBe(REAL_AD_UNIT_IDS.android.appOpen);
  });

  it('uses Google TEST unit defaults in __DEV__ and still honors RC overrides', () => {
    expect(resolveUnitId('rewarded', 'android')).toBe(TEST_AD_UNIT_IDS.rewarded.android);
    expect(resolveUnitId('native', 'ios')).toBe(TEST_AD_UNIT_IDS.native.ios);
    const overridden = resolveUnitId('banner', 'ios', {
      [RC_KEYS.bannerIos]: 'ca-app-pub-1744216572388334/9999999999',
    });
    expect(overridden).toBe('ca-app-pub-1744216572388334/9999999999');
    expect(capsFromValues({ minIntervalMs: 0, maxPerSession: -1 }).minIntervalMs).toBe(DEFAULT_FULLSCREEN_MIN_INTERVAL_MS);
    expect(capsFromValues({ minIntervalMs: 60_000, maxPerSession: 5 }).maxPerSession).toBe(5);
  });
});
