import React, { useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../ui/Text';
import { Pip } from '../ui/Pip';
import { Button } from '../ui/Button';
import { useTheme } from '../ui/theme';
import { baseGoalMl } from '../logic/hydration';
import { useStore } from '../store';
import { enableReminders } from '../reminders';

const STEPS = 4;

export function Onboarding() {
  const { colors } = useTheme();
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [weightKg, setWeightKg] = useState(state.profile.weightKg);
  const [reminders, setReminders] = useState(true);
  const [saving, setSaving] = useState(false);
  const profile = state.profile;
  const goal = baseGoalMl({ weightKg, activity: profile.activity });

  const setWeight = (next: number) => {
    const clamped = Math.min(200, Math.max(30, next));
    setWeightKg(clamped);
    update({ profile: { ...profile, weightKg: clamped } });
  };

  const finish = async () => {
    if (saving) return;
    setSaving(true);
    let on = false;
    if (reminders) {
      on = await enableReminders(profile.wakeHour, profile.sleepHour, goal, state.log);
      if (!on) Alert.alert('Reminders are off', 'You can turn them on any time in Settings.');
    }
    update({
      onboarded: true,
      remindersOn: on,
      petName: 'Pip',
      profile: { ...profile, weightKg },
    });
    setSaving(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingTop: 8, height: 52 }}>
        {step > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setStep(step - 1)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink }}>‹</Text>
          </Pressable>
        )}
        <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
          {Array.from({ length: STEPS }, (_, index) => (
            <View key={index} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: index <= step ? colors.blue : colors.line }} />
          ))}
        </View>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: 16, justifyContent: 'space-between' }}>
        {step === 0 && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <Pip size={230} live />
            <Text style={{ fontSize: 36, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>Meet Pip</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.sub, textAlign: 'center' }}>Your pink axolotl keeps a quiet pond. Each sip fills it a little more.</Text>
          </View>
        )}

        {step === 1 && (
          <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
            <Pip size={120} />
            <Text style={{ fontSize: 32, fontWeight: '800', color: colors.ink }}>Set a daily goal</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.sub }}>Weight gives a starting estimate. It is a general guide, not medical advice.</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Less weight" onPress={() => setWeight(weightKg - 1)} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34, fontWeight: '800', color: colors.blue }}>−</Text>
              </Pressable>
              <View style={{ minWidth: 140, alignItems: 'center', backgroundColor: colors.card, borderRadius: 28, paddingVertical: 14, paddingHorizontal: 12 }}>
                <Text style={{ fontSize: 48, fontWeight: '800', color: colors.blue }}>{weightKg}</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.sub }}>kg</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="More weight" onPress={() => setWeight(weightKg + 1)} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34, fontWeight: '800', color: colors.onPrimary }}>+</Text>
              </Pressable>
            </View>
            <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 18, alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 40, fontWeight: '800', color: colors.ink }}>{goal.toLocaleString()}</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.sub }}>ml suggested today</Text>
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
            <Pip size={140} />
            <Text style={{ fontSize: 32, fontWeight: '800', color: colors.ink }}>Gentle reminders</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.sub }}>A few friendly nudges between when you wake and when you sleep. Nothing after hours.</Text>
            <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink, flex: 1 }}>Remind me to sip</Text>
              <Switch accessibilityLabel="Gentle reminders" value={reminders} onValueChange={setReminders} trackColor={{ false: colors.line, true: colors.blue }} thumbColor={colors.onPrimary} />
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <Pip size={200} live />
            <Text style={{ fontSize: 34, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>You are set</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.sub, textAlign: 'center' }}>
              {`${goal.toLocaleString()} ml a day. ${reminders ? 'Pip will nudge you gently.' : 'Reminders stay off until you want them.'}`}
            </Text>
          </View>
        )}

        <Button
          label={step === 3 ? 'Start sipping' : 'Continue'}
          disabled={saving}
          onPress={() => {
            if (step >= STEPS - 1) { void finish(); return; }
            setStep(step + 1);
          }}
        />
      </View>
    </SafeAreaView>
  );
}
