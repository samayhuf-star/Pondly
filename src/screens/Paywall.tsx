import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip } from '../ui/Pip';
import { PondHero } from '../ui/PondHero';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { cardShadow, space, type, useTheme } from '../ui/theme';
import {
  getLivePaywallPlans,
  hasLiveProducts,
  prefetchProducts,
  purchasePlan,
  restore,
  subscribeCatalog,
} from '../purchases';
import { skuForPlan, type PaywallPlanId } from '../products';
import { track } from '../analytics';
import { PRIVACY_URL, TERMS_URL } from '../config';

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
  | 'other';

type CatalogUiState = 'loading' | 'ready' | 'unavailable';

export const PAYWALL_UNAVAILABLE_COPY = 'Plans are temporarily unavailable. Please try again.';
export const PAYWALL_LOADING_COPY = 'Loading plans…';
export const PAYWALL_PURCHASE_UNAVAILABLE_COPY = 'Purchases are temporarily unavailable. Please try again.';

function catalogStateFromStore(loading: boolean): CatalogUiState {
  if (hasLiveProducts()) return 'ready';
  return loading ? 'loading' : 'unavailable';
}

/**
 * Full-page paywall. Prices come from StoreKit only — never hardcoded USD.
 * While products load, show a spinner; if the fetch misses, show Retry.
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
  const [plans, setPlans] = useState(() => getLivePaywallPlans());
  const [catalogState, setCatalogState] = useState<CatalogUiState>(() => catalogStateFromStore(true));
  const mountAt = useRef(0);
  const selected = plans.find((p) => p.id === plan) ?? plans[0];

  const applyLivePlans = () => {
    const live = getLivePaywallPlans();
    setPlans(live);
    setCatalogState(live.length > 0 ? 'ready' : 'unavailable');
    if (live.length > 0 && !live.some((p) => p.id === plan)) {
      setPlan(live[0].id);
    }
  };

  const refreshCatalog = async () => {
    try {
      await prefetchProducts();
    } catch {
      // StoreKit can fail independently of the rest of the app.
    }
    applyLivePlans();
  };

  useEffect(() => {
    if (mountAt.current === 0) mountAt.current = Date.now();
    const unsub = subscribeCatalog(() => {
      const live = getLivePaywallPlans();
      setPlans(live);
      if (live.length > 0) setCatalogState('ready');
    });
    void prefetchProducts()
      .catch(() => undefined)
      .then(() => {
        const live = getLivePaywallPlans();
        setPlans(live);
        setCatalogState(live.length > 0 ? 'ready' : 'unavailable');
      });
    const loadMs = Math.max(0, Date.now() - mountAt.current);
    void track('paywall_shown', { placement, load_ms: loadMs });
    return unsub;
  }, [placement]);

  const checkout = async () => {
    if (busy || catalogState !== 'ready' || !selected) return;
    setBusy(true);
    try {
      await prefetchProducts();
      const live = getLivePaywallPlans();
      setPlans(live);
      if (live.length === 0) {
        setCatalogState('unavailable');
        Alert.alert('Pondly Pro', PAYWALL_PURCHASE_UNAVAILABLE_COPY);
        return;
      }
      const r = await purchasePlan(skuForPlan(plan));
      if (r === 'purchased') {
        onPro();
        onClose();
      } else if (r === 'unavailable') {
        Alert.alert('Pondly Pro', PAYWALL_PURCHASE_UNAVAILABLE_COPY);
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
        Alert.alert('Nothing to restore', 'No active Pondly Pro purchase was found for this Apple ID.');
      }
    } catch {
      Alert.alert('Restore failed', 'Please try again in a moment.');
    }
  };

  const cta = !selected
    ? 'Continue with Pondly Pro'
    : selected.trial ? 'Start Annual 7-day free trial' : selected.id === 'lifetime' ? 'Unlock lifetime' : 'Continue with Pondly Pro';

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
          <Text style={{ ...type.callout, color: colors.sub, textAlign: 'center' }}>A daily goal that adapts to your day.</Text>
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
          {catalogState === 'loading' ? (
            <View style={{ minHeight: 120, alignItems: 'center', justifyContent: 'center', gap: 10 }} accessibilityLabel={PAYWALL_LOADING_COPY}>
              <ActivityIndicator color={colors.blue} />
              <Text style={{ ...type.subhead, color: colors.sub }}>{PAYWALL_LOADING_COPY}</Text>
            </View>
          ) : null}

          {catalogState === 'unavailable' ? (
            <View style={{ gap: space.sm, alignItems: 'center', paddingVertical: space.md }}>
              <Text style={{ ...type.subhead, color: colors.sub, textAlign: 'center' }}>{PAYWALL_UNAVAILABLE_COPY}</Text>
              <Button label="Retry" kind="soft" onPress={() => { setCatalogState('loading'); void refreshCatalog(); }} />
            </View>
          ) : null}

          {catalogState === 'ready' ? plans.map((p) => {
            const isSelected = plan === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${p.name}, ${p.price}${p.trial ? ', 7-day free trial on the Annual plan' : ''}${p.badge ? `, ${p.badge}` : ''}`}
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
          }) : null}
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: space.screen, paddingTop: space.sm, paddingBottom: space.sm, gap: 10 }}>
        {catalogState === 'unavailable' ? (
          <Button label="Retry" block onPress={() => { setCatalogState('loading'); void refreshCatalog(); }} />
        ) : (
          <Button
            label={cta}
            block
            onPress={checkout}
            disabled={busy || catalogState !== 'ready'}
            loading={busy || catalogState === 'loading'}
          />
        )}
        {catalogState === 'ready' && selected ? (
          <Text style={{ ...type.caption, color: colors.sub, textAlign: 'center' }}>
            {selected.trial
              ? `Annual plan: free for 7 days, then ${selected.price}. Renews automatically until cancelled at least 24 hours before the period ends. Manage in Apple ID settings.`
              : selected.id === 'lifetime'
                ? 'One-time purchase. Pondly Pro stays unlocked on this Apple ID.'
                : `${selected.price}. Renews automatically until cancelled at least 24 hours before the period ends. Manage in Apple ID settings.`}
          </Text>
        ) : (
          <Text style={{ ...type.caption, color: colors.sub, textAlign: 'center' }}>
            Prices load from the App Store for your country or region.
          </Text>
        )}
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
