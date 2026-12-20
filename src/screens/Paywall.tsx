import React, { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip } from '../ui/Pip';
import { PondHero } from '../ui/PondHero';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { cardShadow, space, type, useTheme } from '../ui/theme';
import {
  getPaywallPlansSync,
  prefetchProducts,
  purchasePlan,
  restore,
  subscribeCatalog,
} from '../purchases';
import { skuForPlan, type PaywallPlanId } from '../products';
import { track } from '../analytics';
import { PRIVACY_URL, TERMS_URL } from '../config';
import { ANDROID_FREE_WITH_ADS, storeName } from '../androidFree';

const BENEFITS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'sun', title: 'Goal follows the weather', body: 'Hot days raise today’s goal automatically.' },
  { icon: 'dumbbell', title: 'Extra water for workouts', body: 'Log a workout and Pip adds what you sweat.' },
  { icon: 'bell', title: 'Smarter reminders', body: 'Nudges re-time to match your new goal.' },
];

export type PaywallPlacement =
  | 'onboarding'
  | 'settings'
  | 'forecast'
  | 'locked_pip'
  | 'streak_milestone'
  | 'remove_ads'
  | 'other';

/**
 * Full-page paywall — plans and prices paint on the first frame from the
 * sync product cache (or hard-coded USD fallback). Live StoreKit prices
 * swap in place; no full-screen spinner. Spinner only on the Buy CTA.
 */
export function Paywall({
  onClose,
  onPro,
  placement = 'other',
}: {
  onClose: () => void;
  onPro: () => void;
  placement?: PaywallPlacement;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [plan, setPlan] = useState<PaywallPlanId>('annual');
  const [busy, setBusy] = useState(false);
  // Synchronous first paint — cache or USD fallback, never an empty/loading gate.
  const [plans, setPlans] = useState(() => getPaywallPlansSync());
  const mountAt = useRef(0);
  const selected = plans.find((p) => p.id === plan) ?? plans[2];

  useEffect(() => {
    if (mountAt.current === 0) mountAt.current = Date.now();
    const unsub = subscribeCatalog(() => {
      setPlans(getPaywallPlansSync());
    });
    // Soft refresh in the background; never blocks first paint.
    void prefetchProducts().then(() => setPlans(getPaywallPlansSync()));
    // Prices are visible on frame 0 (sync cache/fallback).
    const loadMs = Math.max(0, Date.now() - mountAt.current);
    void track('paywall_shown', { placement, load_ms: loadMs });
    return unsub;
  }, [placement]);

  const checkout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      // Retry catalog fetch on Continue if store prices never arrived.
      await prefetchProducts();
      setPlans(getPaywallPlansSync());
      const r = await purchasePlan(skuForPlan(plan));
      if (r === 'purchased') {
        onPro();
        onClose();
      } else if (r === 'unavailable') {
        Alert.alert('Pondly Pro', ANDROID_FREE_WITH_ADS ? 'Pondly Pro is not available right now. Please try again in a moment.' : 'Pro is not available in this build yet. Check App Store Connect products.');
      }
    } catch {
      Alert.alert('Pondly Pro', 'Something went wrong starting the purchase. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const doRestore = async () => {
    try {
      const ok = await restore();
      if (ok) {
        onPro();
        Alert.alert('Restored', 'Pondly Pro is active.');
        onClose();
      } else {
        Alert.alert('Nothing to restore', `No active Pondly Pro purchase was found for this ${storeName()}.`);
      }
    } catch {
      Alert.alert('Restore failed', 'Please try again in a moment.');
    }
  };

  const manageText = ANDROID_FREE_WITH_ADS ? 'Google Play › Payments & subscriptions' : 'Apple ID settings';
  const cta = selected.trial ? 'Start 7-day free trial' : selected.id === 'lifetime' ? 'Unlock lifetime' : 'Continue with Pondly Pro';

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.md, gap: space.md }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingTop: space.sm }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12}
            style={[{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }, cardShadow(colors)]}>
            <Icon name="close" size={18} color={colors.sub} strokeWidth={2.4} />
          </Pressable>
        </View>

        {/* Local SVG + bundled Pip PNG only — no remote hero / Lottie / video. */}
        <PondHero progress={0.55} width={width - space.screen * 2} height={180}>
          <Pip size={150} mood="thrilled" live={false} />
        </PondHero>

        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text accessibilityRole="header" style={{ ...type.title, color: colors.ink, textAlign: 'center' }}>Pondly Pro</Text>
          <Text style={{ ...type.callout, color: colors.sub, textAlign: 'center' }}>{ANDROID_FREE_WITH_ADS ? 'Remove all ads and unlock a goal that adapts to your day.' : 'A daily goal that adapts to your day.'}</Text>
        </View>

        <View style={{ gap: 14 }}>
          {BENEFITS.map((b) => (
            <View key={b.title} accessible accessibilityLabel={`${b.title}. ${b.body}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={b.icon} size={22} color={colors.blue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ ...type.headline, color: colors.ink }}>{b.title}</Text>
                <Text style={{ ...type.subhead, color: colors.sub }}>{b.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: space.sm, marginTop: space.xs }}>
          {plans.map((p) => {
            const isSelected = plan === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${p.name}, ${p.price}${p.trial ? ', 7-day free trial' : ''}${p.badge ? `, ${p.badge}` : ''}`}
                onPress={() => setPlan(p.id)}
                style={[{ minHeight: 64, borderRadius: 20, backgroundColor: colors.card, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: isSelected ? colors.blue : colors.line }, cardShadow(colors)]}
              >
                <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: isSelected ? colors.blue : colors.line, backgroundColor: isSelected ? colors.blue : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {isSelected && <Icon name="check" size={14} color={colors.onPrimary} strokeWidth={3} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ ...type.headline, color: colors.ink }}>{p.name}</Text>
                  <Text style={{ ...type.caption, color: colors.sub }}>{p.detail}</Text>
                </View>
                <Text style={{ ...type.subhead, color: colors.ink }}>{p.price}</Text>
                {p.badge && (
                  <View style={{ position: 'absolute', top: -11, right: 16, backgroundColor: colors.blue, borderRadius: 999, paddingHorizontal: 10, height: 22, justifyContent: 'center' }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.onPrimary }}>{p.badge}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: space.screen, paddingTop: space.sm, paddingBottom: space.sm, gap: 10 }}>
        <Button label={cta} block onPress={checkout} disabled={busy} loading={busy} />
        <Text style={{ ...type.caption, color: colors.sub, textAlign: 'center' }}>
          {selected.trial
            ? `Free for 7 days, then ${selected.price}. Renews automatically until cancelled at least 24 hours before the period ends. Manage in ${manageText}.`
            : selected.id === 'lifetime'
              ? `One-time purchase. Pondly Pro stays unlocked on this ${storeName()}.`
              : `${selected.price}. Renews automatically until cancelled at least 24 hours before the period ends. Manage in ${manageText}.`}
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
          <Text accessibilityRole="button" onPress={doRestore} style={{ ...type.caption, fontWeight: '600', color: colors.blue }}>Restore</Text>
          <Text style={{ ...type.caption, color: colors.sub }}>·</Text>
          <Text accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)} style={{ ...type.caption, fontWeight: '600', color: colors.blue }}>Terms of Use</Text>
          <Text style={{ ...type.caption, color: colors.sub }}>·</Text>
          <Text accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} style={{ ...type.caption, fontWeight: '600', color: colors.blue }}>Privacy Policy</Text>
        </View>
      </View>
    </Screen>
  );
}
