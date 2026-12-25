import React, { useEffect, useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip } from '../ui/Pip';
import { Icon, type IconName } from '../ui/Icon';
import { cardShadow, space, type, useTheme } from '../ui/theme';
import { useStore } from '../store';
import { disableReminders, enableReminders } from '../reminders';
import { buyLifetime, openCustomerCenter, planState, restore } from '../purchases';
import type { PlanState } from '../entitlement';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../config';
import { Paywall } from './Paywall';
import { ANDROID_FREE_WITH_ADS, ANDROID_NO_PAYWALL, storeName } from '../androidFree';

interface Row {
  icon: IconName;
  tint: string;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
}

export function Settings({
  pro,
  featuresUnlocked,
  onPro,
  onOpenForecast,
  onOpenPaywall,
}: {
  pro: boolean;
  /** Android free-with-ads: every feature is available even when ads are still on (pro = false). */
  featuresUnlocked?: boolean;
  onPro: () => void;
  onOpenForecast: () => void;
  onOpenPaywall?: () => void;
}) {
  const { colors } = useTheme();
  const { state, goalToday, update, reset } = useStore();
  const p = state.profile;
  const [plan, setPlan] = useState<PlanState>({ pro, payingRecurring: false, lifetime: false });
  const [paywallOpen, setPaywallOpen] = useState(false);
  const openPaywall = () => { if (onOpenPaywall) onOpenPaywall(); else setPaywallOpen(true); };
  useEffect(() => { void planState().then(setPlan); }, [pro]);
  const featuresOn = featuresUnlocked ?? pro;

  const toggle = async (on: boolean) => {
    if (on) {
      const ok = await enableReminders(p.wakeHour, p.sleepHour, goalToday, state.log);
      if (!ok) {
        Alert.alert('Notifications are blocked', ANDROID_FREE_WITH_ADS ? 'Turn them on for Pondly in Android Settings.' : 'Turn them on for Pondly in iOS Settings.', [
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
          { text: 'OK' },
        ]);
        return;
      }
      update({ remindersOn: true });
    } else {
      await disableReminders();
      update({ remindersOn: false });
    }
  };

  const doRestore = async () => {
    try {
      const ok = await restore();
      if (ok) {
        onPro();
        Alert.alert('Restored', 'Pondly Pro is active.');
      } else {
        Alert.alert('Nothing to restore', `No active Pondly Pro purchase was found for this ${storeName()}.`);
      }
    } catch {
      Alert.alert('Restore failed', 'Please try again in a moment.');
    }
  };

  const getLifetime = async () => {
    try {
      const r = await buyLifetime();
      if (r === 'purchased') {
        onPro();
        void planState().then(setPlan);
        Alert.alert('Lifetime unlocked', 'Thank you! Pondly Pro is yours for good. Your current subscription can be cancelled in Manage subscription.');
      } else if (r === 'unavailable') {
        Alert.alert('Lifetime plan', 'Not available right now.');
      }
    } catch {
      Alert.alert('Lifetime plan', 'Something went wrong. Please try again.');
    }
  };

  const confirmReset = () =>
    Alert.alert('Delete all data?', 'This removes your logs and settings from this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try { await disableReminders(); } catch { /* ignore */ }
            // Brief delay so the confirm alert finishes dismissing before onboarding mounts.
            setTimeout(() => reset(), 350);
          })();
        },
      },
    ]);

  const hydration: Row[] = [
    { icon: 'target', tint: colors.blue, label: 'Goal today', value: `${goalToday.toLocaleString()} ml` },
    {
      icon: 'bell',
      tint: colors.apricot,
      label: 'Reminders',
      right: (
        <Switch accessibilityLabel="Reminders" value={state.remindersOn} onValueChange={toggle} trackColor={{ false: colors.line, true: colors.blue }} thumbColor={colors.onPrimary} />
      ),
    },
    { icon: 'sun', tint: colors.gold, label: 'Thirst Forecast', value: featuresOn ? 'On' : 'Pro', onPress: onOpenForecast },
  ];
  const purchases: Row[] = [
    ...(pro && !plan.lifetime ? [{ icon: 'crown' as IconName, tint: colors.gold, label: 'Change plan', onPress: openPaywall }] : []),
    ...(plan.payingRecurring ? [{ icon: 'sparkle' as IconName, tint: colors.blue, label: 'Get Lifetime, one payment', onPress: getLifetime }] : []),
    ...(pro ? [{ icon: 'doc' as IconName, tint: colors.waterDeep, label: 'Manage subscription', onPress: () => void openCustomerCenter() }] : []),
    { icon: 'restore', tint: colors.waterDeep, label: 'Restore Purchases', onPress: doRestore },
  ];
  const about: Row[] = [
    { icon: 'shield', tint: colors.blue, label: 'Privacy Policy', onPress: () => Linking.openURL(PRIVACY_URL) },
    { icon: 'doc', tint: colors.sub, label: 'Terms of Use', onPress: () => Linking.openURL(TERMS_URL) },
    { icon: 'mail', tint: colors.waterDeep, label: 'Contact support', onPress: () => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Pondly%20support`) },
  ];
  const data: Row[] = [{ icon: 'trash', tint: colors.danger, label: 'Delete all my data', onPress: confirmReset, danger: true }];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingTop: space.sm, paddingBottom: space.xl, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink }}>Settings</Text>

        {!ANDROID_NO_PAYWALL && <Pressable
          accessibilityRole="button"
          accessibilityLabel={pro ? 'Pondly Pro is active' : ANDROID_FREE_WITH_ADS ? 'Remove ads with Pondly Pro' : 'Try Pondly Pro free for 7 days'}
          disabled={pro}
          onPress={openPaywall}
          style={[{ borderRadius: 24, backgroundColor: colors.card, padding: space.md, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }, cardShadow(colors)]}
        >
          <View style={{ width: 76, height: 76, borderRadius: 20, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' }}>
            <Pip size={70} mood={pro ? 'thrilled' : 'happy'} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="crown" size={18} color={colors.gold} />
              <Text style={{ ...type.headline, color: colors.ink }}>Pondly Pro</Text>
            </View>
            <Text style={{ ...type.subhead, color: colors.sub }}>{pro ? 'Active. Thank you for supporting Pip!' : ANDROID_FREE_WITH_ADS ? 'Remove all ads. Weekly, monthly, annual or lifetime.' : 'Goals that follow weather and workouts.'}</Text>
            {!pro && <Text style={{ ...type.subhead, fontWeight: '600', color: colors.blue }}>{ANDROID_FREE_WITH_ADS ? 'Remove ads' : 'Try 7 days free'}</Text>}
          </View>
          {!pro && <Icon name="chevron" size={18} color={colors.sub} />}
        </Pressable>}

        <Group title="Hydration" rows={hydration} />
        {!ANDROID_NO_PAYWALL && <Group title="Purchases" rows={purchases} footer={ANDROID_FREE_WITH_ADS ? 'Pondly Pro removes all ads. Subscriptions renew automatically until you cancel in Google Play › Payments & subscriptions at least 24 hours before the period ends. Lifetime is a one-time purchase.' : 'Pondly Pro starts with a 7-day free trial, then renews automatically until you cancel in your Apple ID settings at least 24 hours before the period ends.'} />}
        <Group title="About" rows={about} />
        <Group rows={data} />

        <Text style={{ ...type.caption, color: colors.sub, textAlign: 'center' }}>Pondly {ANDROID_NO_PAYWALL ? '1.1.0' : '1.0.0'}</Text>
      </ScrollView>

      <Modal visible={paywallOpen && !ANDROID_NO_PAYWALL} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPaywallOpen(false)}>
        <Paywall placement="settings" onClose={() => setPaywallOpen(false)} onPro={() => { onPro(); void planState().then(setPlan); }} />
      </Modal>
    </Screen>
  );
}

function Group({ title, rows, footer }: { title?: string; rows: Row[]; footer?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {title && <Text style={{ ...type.caption, color: colors.sub, textTransform: 'uppercase', letterSpacing: 0.6, marginLeft: space.md }}>{title}</Text>}
      <View style={[{ backgroundColor: colors.card, borderRadius: 20 }, cardShadow(colors)]}>
        {rows.map((row, index) => {
          const content = (
            <>
              <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: row.tint, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={row.icon} size={17} color={colors.onPrimary} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 52, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.line, paddingRight: space.md, gap: 8 }}>
                <Text style={{ ...type.body, flex: 1, color: row.danger ? colors.danger : colors.ink }}>{row.label}</Text>
                {row.value && <Text style={{ ...type.body, color: colors.sub }}>{row.value}</Text>}
                {row.right}
                {row.onPress && !row.right && <Icon name="chevron" size={16} color={colors.sub} />}
              </View>
            </>
          );
          const rowStyle = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingLeft: space.md };
          return row.onPress ? (
            <Pressable key={row.label} accessibilityRole="button" accessibilityLabel={row.label} onPress={row.onPress} style={({ pressed }) => [rowStyle, { opacity: pressed ? 0.6 : 1 }]}>
              {content}
            </Pressable>
          ) : (
            <View key={row.label} accessible={!row.right} accessibilityLabel={row.value ? `${row.label}, ${row.value}` : undefined} style={rowStyle}>
              {content}
            </View>
          );
        })}
      </View>
      {footer && <Text style={{ ...type.caption, color: colors.sub, marginHorizontal: space.md, lineHeight: 18 }}>{footer}</Text>}
    </View>
  );
}
