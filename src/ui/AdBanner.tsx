import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import {
  currentBannerUnitId,
  getRequestNonPersonalizedAdsOnly,
  onAdsReady,
} from '../ads';
import { canShowBanner } from '../adsLogic';
import { useTheme } from './theme';

type BannerMod = {
  BannerAd: React.ComponentType<{
    unitId: string;
    size: string;
    requestOptions?: { requestNonPersonalizedAdsOnly?: boolean };
    onAdLoaded?: () => void;
    onAdFailedToLoad?: () => void;
  }>;
  BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: string };
};

/**
 * Tasteful adaptive banner for free users on Today / History.
 * Hidden immediately when `pro` becomes true (purchase / restore).
 */
export function AdBanner({ pro }: { pro: boolean }) {
  const { colors } = useTheme();
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [mod, setMod] = useState<BannerMod | null>(null);

  useEffect(() => onAdsReady(setReady), []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;
    void import('react-native-google-mobile-ads')
      .then((m) => {
        if (cancelled) return;
        setMod({
          BannerAd: m.BannerAd as unknown as BannerMod['BannerAd'],
          BannerAdSize: m.BannerAdSize,
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (!canShowBanner({ pro, adsReady: ready, onboarding: false }) || !mod) return null;

  const { BannerAd, BannerAdSize } = mod;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        backgroundColor: colors.card,
        borderTopWidth: 0.5,
        borderTopColor: colors.line,
        alignItems: 'center',
        overflow: 'hidden',
        minHeight: loaded ? undefined : 50,
        opacity: loaded ? 1 : 0.92,
      }}
    >
      <BannerAd
        unitId={currentBannerUnitId()}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: getRequestNonPersonalizedAdsOnly() }}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setLoaded(false)}
      />
    </View>
  );
}
