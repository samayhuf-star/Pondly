import React, { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip } from '../ui/Pip';
import { PondHero } from '../ui/PondHero';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { cardShadow, space, type, useTheme } from '../ui/theme';
import { restore, showPaywall } from '../purchases';
import { PRIVACY_URL, TERMS_URL } from '../config';

type PlanId = 'annual' | 'monthly';

const BENEFITS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'sun', title: 'Goal follows the weather', body: 'Hot day? Thirst Forecast raises today’s goal for you.' },
  { icon: 'dumbbell', title: 'Extra water for workouts', body: 'Log a workout and Pip adds what you sweat out.' },
  { icon: 'bell', title: 'Smarter reminders', body: 'Reminders re-time themselves to your new goal.' },
];

const PLANS: { id: PlanId; name: string; price: string; detail: string; badge?: string }[] = [
  { id: 'annual', name: 'Annual', price: '$29.99 / year', detail: 'Just $2.50 a month', badge: 'Best value' },
  { id: 'monthly', name: 'Monthly', price: '$5.99 / month', detail: 'Cancel any time' },
];

export function Paywall({ onClose, onPro }: { onClose: () => void; onPro: () => void }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [plan, setPlan] = useState<PlanId>('annual');
  const [busy, setBusy] = useState(false);

  const checkout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await showPaywall();
      if (r === 'purchased') {
        onPro();
        onClose();
      } else if (r === 'unavailable') {
        Alert.alert('Pondly Pro', 'Pro is not available in this build yet.');
      }
    } catch {
      Alert.alert('Pondly Pro', 'Something went wrong opening the paywall. Please try again.');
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

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.md, gap: space.md }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingTop: space.sm }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12}
            style={[{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }, cardShadow(colors)]}>
            <Icon name="close" size={18} color={colors.sub} strokeWidth={2.4} />
          </Pressable>
        </View>

        <PondHero progress={0.55} width={width - space.screen * 2} height={200}>
          <Pip size={170} mood="thrilled" live />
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
          {PLANS.map((p) => {
            const selected = plan === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${p.name}, ${p.price}, 7-day free trial${p.badge ? `, ${p.badge}` : ''}`}
                onPress={() => setPlan(p.id)}
                style={[{ minHeight: 68, borderRadius: 20, backgroundColor: colors.card, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: selected ? colors.blue : colors.line }, cardShadow(colors)]}
              >
                <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: selected ? colors.blue : colors.line, backgroundColor: selected ? colors.blue : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {selected && <Icon name="check" size={14} color={colors.onPrimary} strokeWidth={3} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ ...type.headline, color: colors.ink }}>{p.name}</Text>
                  <Text style={{ ...type.caption, color: colors.sub }}>{p.detail}</Text>
                </View>
                <Text style={{ ...type.headline, color: colors.ink }}>{p.price}</Text>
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
        <Button label="Start 7-day free trial" block onPress={checkout} disabled={busy} />
        <Text style={{ ...type.caption, color: colors.sub, textAlign: 'center' }}>
          {`Free for 7 days, then ${PLANS.find((p) => p.id === plan)?.price}. Renews automatically until cancelled at least 24 hours before the period ends. Manage in Apple ID settings.`}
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
