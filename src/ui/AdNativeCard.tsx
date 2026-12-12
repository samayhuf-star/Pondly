import React, { useEffect, useState } from 'react';
import { Image, Platform, Text as RNText, View } from 'react-native';
import {
  currentNativeUnitId,
  getAdsReady,
  getRequestNonPersonalizedAdsOnly,
  onAdsReady,
} from '../ads';
import { canShowNative } from '../adsLogic';
import { Card } from './Card';
import { space, type, useTheme } from './theme';

type LoadedNativeAd = {
  headline: string;
  body: string;
  callToAction: string;
  advertiser: string | null;
  icon: { url: string } | null;
  destroy: () => void;
};

/**
 * Native ad card for the History feed (free users only).
 * Uses the platform native unit from admobConfig (Android real; iOS Google TEST until live).
 */
export function AdNativeCard({ pro, onboarding = false }: { pro: boolean; onboarding?: boolean }) {
  const { colors } = useTheme();
  const [ready, setReady] = useState(getAdsReady());
  const [payload, setPayload] = useState<{
    ad: LoadedNativeAd;
    // Dynamic native components from react-native-google-mobile-ads
    NativeAdView: React.ComponentType<{ nativeAd: LoadedNativeAd; style?: object; children?: React.ReactNode }>;
    NativeAsset: React.ComponentType<{ assetType: string; children: React.ReactElement }>;
    NativeAssetType: Record<string, string>;
  } | null>(null);

  useEffect(() => onAdsReady(setReady), []);

  const allowed = canShowNative({ pro, adsReady: ready, onboarding });

  useEffect(() => {
    if (!allowed || Platform.OS === 'web') return;
    let cancelled = false;
    let loaded: LoadedNativeAd | null = null;

    void (async () => {
      try {
        const m = await import('react-native-google-mobile-ads');
        const nativeAd = await m.NativeAd.createForAdRequest(currentNativeUnitId(), {
          requestNonPersonalizedAdsOnly: getRequestNonPersonalizedAdsOnly(),
        });
        if (cancelled) {
          nativeAd.destroy();
          return;
        }
        loaded = nativeAd as unknown as LoadedNativeAd;
        setPayload({
          ad: loaded,
          NativeAdView: m.NativeAdView as unknown as React.ComponentType<{ nativeAd: LoadedNativeAd; style?: object; children?: React.ReactNode }>,
          NativeAsset: m.NativeAsset as unknown as React.ComponentType<{ assetType: string; children: React.ReactElement }>,
          NativeAssetType: m.NativeAssetType as unknown as Record<string, string>,
        });
      } catch {
        // Native ads optional when SDK / unit unavailable.
      }
    })();

    return () => {
      cancelled = true;
      loaded?.destroy();
    };
  }, [allowed]);

  if (!allowed || !payload) return null;

  const { ad, NativeAdView, NativeAsset, NativeAssetType } = payload;

  return (
    <Card style={{ gap: space.sm, paddingVertical: space.md }} accessibilityLabel="Sponsored">
      <RNText style={{ ...type.caption, color: colors.sub, textTransform: 'uppercase', letterSpacing: 0.5 }}>Sponsored</RNText>
      <NativeAdView nativeAd={ad} style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          {ad.icon?.url ? (
            <NativeAsset assetType={NativeAssetType.ICON}>
              <Image source={{ uri: ad.icon.url }} style={{ width: 40, height: 40, borderRadius: 10 }} />
            </NativeAsset>
          ) : null}
          <View style={{ flex: 1, gap: 2 }}>
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <RNText style={{ ...type.headline, color: colors.ink }} numberOfLines={2}>{ad.headline}</RNText>
            </NativeAsset>
            {ad.advertiser ? (
              <NativeAsset assetType={NativeAssetType.ADVERTISER}>
                <RNText style={{ ...type.caption, color: colors.sub }} numberOfLines={1}>{ad.advertiser}</RNText>
              </NativeAsset>
            ) : null}
          </View>
        </View>
        <NativeAsset assetType={NativeAssetType.BODY}>
          <RNText style={{ ...type.subhead, color: colors.sub }} numberOfLines={3}>{ad.body}</RNText>
        </NativeAsset>
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <View style={{ alignSelf: 'flex-start', backgroundColor: colors.blue, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 }}>
            <RNText style={{ ...type.caption, color: colors.onPrimary }}>{ad.callToAction}</RNText>
          </View>
        </NativeAsset>
      </NativeAdView>
    </Card>
  );
}
