import React, { useEffect, useState } from 'react';
import { Alert, Linking, Modal, ScrollView, Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../ui/Button';
import { Pip } from '../ui/Pip';
import { useTheme } from '../ui/theme';
import { useStore } from '../store';
import { disableReminders, enableReminders } from '../reminders';
import { buyLifetime, openCustomerCenter, planState, restore, showPaywall, type PlanState } from '../purchases';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../config';

export function Settings({
  pro,
  onPro,
  onOpenForecast,
}: {
  pro: boolean;
  onPro: () => void;
  onOpenForecast: () => void;
}) {
  const { colors } = useTheme();
  const { state, goalToday, update, reset } = useStore();
  const p = state.profile;
  const [plan, setPlan] = useState<PlanState>({ pro, payingRecurring: false, lifetime: false });
  const [paywallOpen, setPaywallOpen] = useState(false);
  useEffect(() => { void planState().then(setPlan); }, [pro]);

  const toggle = async (on: boolean) => {
    if (on) {
      const ok = await enableReminders(p.wakeHour, p.sleepHour, goalToday, state.log);
      if (!ok) {
        Alert.alert('Notifications are blocked', 'Turn them on for Pondly in iOS Settings.', [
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
        Alert.alert('Nothing to restore', 'No active Pondly Pro purchase was found for this Apple ID.');
      }
    } catch {
      Alert.alert('Restore failed', 'Please try again in a moment.');
    }
  };

  const upgrade = async () => {
    setPaywallOpen(true);
  };

  const startCheckout = async () => {
    try {
      const r = await showPaywall();
      if (r === 'purchased') {
        onPro();
        void planState().then(setPlan);
        setPaywallOpen(false);
      } else if (r === 'unavailable') {
        Alert.alert('Pondly Pro', 'Pro is not available in this build yet.');
      }
    } catch {
      Alert.alert('Pondly Pro', 'Something went wrong opening the paywall. Please try again.');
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

  const card = {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
  } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 22, gap: 16, paddingBottom: 40 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.ink }}>Settings</Text>

        <View style={card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '800', fontSize: 17, color: colors.ink }}>Reminders</Text>
            <Switch
              accessibilityLabel="Reminders"
              value={state.remindersOn}
              onValueChange={toggle}
              trackColor={{ false: colors.line, true: colors.blue }}
              thumbColor={colors.onPrimary}
            />
          </View>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>{`Goal today: ${goalToday.toLocaleString()} ml`}</Text>
        </View>

        <View style={card}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: colors.ink }}>Thirst Forecast</Text>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>Adapt today&apos;s goal to weather and workouts.</Text>
          <Button label="Open Forecast" kind="soft" onPress={onOpenForecast} />
        </View>

        <View style={card}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: colors.ink }}>Pondly Pro</Text>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>
            {pro ? 'Active. Thank you!' : 'Thirst Forecast on your daily goal, with a calm Pro experience.'}
          </Text>
          {!pro && <Button label="See Pondly Pro" onPress={upgrade} />}
          {pro && !plan.lifetime && <Button label="Change plan" kind="soft" onPress={upgrade} />}
          {plan.payingRecurring && <Button label="Get Lifetime, one payment" onPress={getLifetime} />}
          {pro && <Button label="Manage subscription" onPress={openCustomerCenter} />}
          <Button label="Restore Purchases" kind="soft" onPress={doRestore} />
          <Text style={{ color: colors.sub, fontSize: 12, lineHeight: 17 }}>
            Pondly Pro starts with a 7-day free trial, then renews automatically at the price shown on the Pro screen until you cancel.
            Cancel any time in your Apple ID subscription settings, at least 24 hours before the period ends.
          </Text>
        </View>

        <View style={card}>
          <Button label="Privacy Policy" kind="ghost" onPress={() => Linking.openURL(PRIVACY_URL)} />
          <Button label="Terms of Use" kind="ghost" onPress={() => Linking.openURL(TERMS_URL)} />
          <Button label="Contact support" kind="ghost" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Pondly%20support`)} />
          <Button label="Delete all my data" kind="ghost" onPress={confirmReset} />
        </View>
      </ScrollView>

      <Modal visible={paywallOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPaywallOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <ScrollView contentContainerStyle={{ padding: 22, gap: 16, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 28, fontWeight: '800', color: colors.ink }}>Pondly Pro</Text>
              <Button label="Close" kind="soft" onPress={() => setPaywallOpen(false)} />
            </View>
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
              <Pip size={140} live />
              <Text style={{ fontSize: 20, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>Let Pip adapt your pond</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.sub, textAlign: 'center' }}>
                Unlock Thirst Forecast so today&apos;s goal follows heat and workouts.
              </Text>
            </View>
            <View style={card}>
              <Text style={{ fontWeight: '800', fontSize: 16, color: colors.ink }}>Plans</Text>
              <Text style={{ color: colors.ink, fontWeight: '700' }}>Weekly — $2.99</Text>
              <Text style={{ color: colors.ink, fontWeight: '700' }}>Monthly — $5.99</Text>
              <Text style={{ color: colors.ink, fontWeight: '700' }}>Annual — $29.99</Text>
              <Text style={{ color: colors.sub, fontWeight: '600', fontSize: 13, lineHeight: 18 }}>
                7-day free trial on subscriptions. After the trial, payment is charged to your Apple ID and the plan renews automatically unless you cancel at least 24 hours before the end of the current period. Manage or cancel in Settings → Apple ID → Subscriptions.
              </Text>
            </View>
            <Button label="Start free trial" onPress={startCheckout} />
            <Button label="Restore Purchases" kind="soft" onPress={doRestore} />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
              <Button label="Terms of Use" kind="ghost" onPress={() => Linking.openURL(TERMS_URL)} />
              <Button label="Privacy Policy" kind="ghost" onPress={() => Linking.openURL(PRIVACY_URL)} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
