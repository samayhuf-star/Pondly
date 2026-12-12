import {
  adsAllowedForEntitlement,
  canShowBanner,
  canShowInterstitial,
} from './adsLogic';
import {
  ADMOB_PUBLISHER_ID,
  INTERSTITIAL_MIN_INTERVAL_MS,
  REAL_AD_UNIT_IDS,
  TEST_AD_UNIT_IDS,
  USE_ADMOB_TEST_IDS,
  bannerUnitId,
  interstitialUnitId,
} from './admobConfig';

describe('ad gating', () => {
  it('hides banners for Pro subscribers', () => {
    expect(canShowBanner({ pro: true, adsReady: true })).toBe(false);
  });

  it('shows banners for free users once ads are ready', () => {
    expect(canShowBanner({ pro: false, adsReady: true })).toBe(true);
    expect(canShowBanner({ pro: false, adsReady: false })).toBe(false);
  });

  it('stops all ads immediately after entitlement', () => {
    expect(adsAllowedForEntitlement(true)).toBe(false);
    expect(adsAllowedForEntitlement(false)).toBe(true);
  });
});

describe('interstitial frequency cap', () => {
  const base = {
    pro: false,
    adsReady: true,
    isFirstSession: false,
    lastShownAtMs: null as number | null,
    nowMs: 1_000_000,
  };

  it('blocks interstitials in the first session', () => {
    expect(canShowInterstitial({ ...base, isFirstSession: true })).toBe(false);
  });

  it('blocks interstitials for Pro users', () => {
    expect(canShowInterstitial({ ...base, pro: true })).toBe(false);
  });

  it('allows an interstitial after the first session with no prior show', () => {
    expect(canShowInterstitial(base)).toBe(true);
  });

  it('enforces a 3-minute gap between interstitials', () => {
    expect(
      canShowInterstitial({
        ...base,
        lastShownAtMs: base.nowMs - INTERSTITIAL_MIN_INTERVAL_MS + 1,
      }),
    ).toBe(false);
    expect(
      canShowInterstitial({
        ...base,
        lastShownAtMs: base.nowMs - INTERSTITIAL_MIN_INTERVAL_MS,
      }),
    ).toBe(true);
  });
});

describe('admob config placeholders', () => {
  it('uses Google test unit IDs while USE_ADMOB_TEST_IDS is true', () => {
    expect(USE_ADMOB_TEST_IDS).toBe(true);
    expect(ADMOB_PUBLISHER_ID).toBe('pub-1744216572388334');
    expect(bannerUnitId('ios')).toBe(TEST_AD_UNIT_IDS.banner);
    expect(interstitialUnitId('android')).toBe(TEST_AD_UNIT_IDS.interstitial);
  });

  it('keeps real ID slots under the Pondly publisher prefix', () => {
    expect(REAL_AD_UNIT_IDS.ios.banner.startsWith('ca-app-pub-1744216572388334/')).toBe(true);
    expect(REAL_AD_UNIT_IDS.android.interstitial.startsWith('ca-app-pub-1744216572388334/')).toBe(true);
  });
});
