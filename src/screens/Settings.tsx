import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../ui/Button';
import { useTheme } from '../ui/theme';
import { useStore } from '../store';
import { disableReminders, enableReminders } from '../reminders';
import { useHealthSync } from '../services/healthSync';
import { buyLifetime, openCustomerCenter, planState, restore, showPaywall, type PlanState } from '../purchases';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../config';

export function Settings({ pro, onPro, onClose }: { pro: boolean; onPro: () => void; onClose: () => void }) {
  const { colors } = useTheme();
  const { status, connect } = useHealthSync();
  const { state, goalToday, update, reset } = useStore();
  const p = state.profile;
  const [plan, setPlan] = useState<PlanState>({ pro, payingRecurring: false, lifetime: false });
  useEffect(() => { void planState().then(setPlan); }, [pro]);

  const toggle = async (on: boolean) => {
    if (on) {
      const ok = await enableReminders(p.wakeHour, p.sleepHour, goalToday, state.log);
      if (!ok) { Alert.alert('Notifications are blocked', 'Turn them on for Pondly in iOS Settings.', [{ text: 'Open Settings', onPress: () => Linking.openSettings() }, { text: 'OK' }]); return; }
      update({ remindersOn: true });
    } else { await disableReminders(); update({ remindersOn: false }); }
  };

  const doRestore = async () => {
    const ok = await restore();
    if (ok) { onPro(); Alert.alert('Restored', 'Pondly Pro is active.'); } else Alert.alert('Nothing to restore', 'No active Pondly Pro purchase was found for this Apple ID.');
  };

  const upgrade = async () => {
    const r = await showPaywall();
    if (r === 'purchased') { onPro(); void planState().then(setPlan); }
    else if (r === 'unavailable') Alert.alert('Pondly Pro', 'Pro is not available in this build yet.');
  };

  const getLifetime = async () => {
    const r = await buyLifetime();
    if (r === 'purchased') { onPro(); void planState().then(setPlan); Alert.alert('Lifetime unlocked', 'Thank you! Pondly Pro is yours for good. Your current subscription can be cancelled in Manage subscription.'); }
    else if (r === 'unavailable') Alert.alert('Lifetime plan', 'Not available right now.');
  };

  const confirmReset = () =>
    Alert.alert('Delete all data?', 'This removes your logs and settings from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await disableReminders(); reset(); onClose(); } },
    ]);

  const card = { backgroundColor: colors.card, borderRadius: 24, padding: 18, gap: 12 } as const;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 30, fontWeight: '800', color: colors.ink }}>Settings</Text>
          <Button label="Done" kind="soft" onPress={onClose} />
        </View>
        <View style={card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '800', fontSize: 17, color: colors.ink }}>Reminders</Text>
            <Switch accessibilityLabel="Reminders" value={state.remindersOn} onValueChange={toggle} trackColor={{ false: colors.line, true: colors.blue }} thumbColor={colors.onPrimary} />
          </View>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>Goal today: {goalToday.toLocaleString()} ml</Text>
        </View>
        <View style={card}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: colors.ink }}>Apple Health</Text>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>Sync water you log with Apple Health or Health Connect. Your Pondly history stays on this device either way.</Text>
          <Button
            label={status.label}
            kind="soft"
            onPress={async () => {
              const next = await connect();
              if (!next.available) Alert.alert('Coming soon', next.reason ?? 'Health sync is not linked in this build yet.');
            }}
          />
        </View>
        <View style={card}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: colors.ink }}>Pondly Pro</Text>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>{pro ? 'Active. Thank you!' : 'Apply the Thirst Forecast to your daily goal.'}</Text>
          {!pro && <Button label="See Pro options" onPress={upgrade} />}
          {pro && !plan.lifetime && <Button label="Change plan" kind="soft" onPress={upgrade} />}
          {plan.payingRecurring && <Button label="Get Lifetime, one payment" onPress={getLifetime} />}
          {pro && <Button label="Manage subscription" onPress={openCustomerCenter} />}
          <Button label="Restore Purchases" kind="soft" onPress={doRestore} />
          <Text style={{ color: colors.sub, fontSize: 12, lineHeight: 17 }}>Pondly Pro starts with a 7-day free trial, then renews automatically at the price shown on the Pro screen until you cancel. Cancel any time in your Apple ID subscription settings, at least 24 hours before the period ends. See the Terms of Use and Privacy Policy below.</Text>
        </View>
        <View style={card}>
          <Button label="Privacy Policy" kind="ghost" onPress={() => Linking.openURL(PRIVACY_URL)} />
          <Button label="Terms of Use" kind="ghost" onPress={() => Linking.openURL(TERMS_URL)} />
          <Button label="Contact support" kind="ghost" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Pondly%20support`)} />
          <Button label="Delete all my data" kind="ghost" onPress={confirmReset} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
