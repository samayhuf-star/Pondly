import React, { useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../ui/Text';
import { Pip } from '../ui/Pip';
import { Button } from '../ui/Button';
import { useTheme } from '../ui/theme';
import { baseGoalMl, type Activity } from '../logic/hydration';
import { useStore } from '../store';
import { enableReminders } from '../reminders';

const STEPS = 4;
const ACTIVITIES: { id: Activity; label: string; hint: string }[] = [
  { id: 'low', label: 'Light', hint: 'Mostly sitting' },
  { id: 'moderate', label: 'Active', hint: 'Walks or light workouts' },
  { id: 'high', label: 'Very active', hint: 'Hard training days' },
];

export function Onboarding() {
  const { colors } = useTheme();
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [weightKg, setWeightKg] = useState(state.profile.weightKg);
  const [activity, setActivity] = useState<Activity>(state.profile.activity);
  const [reminders, setReminders] = useState(true);
  const [saving, setSaving] = useState(false);
  const profile = state.profile;
  const goal = baseGoalMl({ weightKg, activity });

  const setWeight = (next: number) => {
    const clamped = Math.min(200, Math.max(30, next));
    setWeightKg(clamped);
    update({ profile: { ...profile, weightKg: clamped, activity } });
  };

  const pickActivity = (next: Activity) => {
    setActivity(next);
    update({ profile: { ...profile, weightKg, activity: next } });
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
      profile: { ...profile, weightKg, activity },
    });
    setSaving(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingTop: 8, height: 52 }}>
        {step > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setStep(step - 1)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line }}>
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
            <View style={{ backgroundColor: colors.sky, borderRadius: 40, padding: 20, borderWidth: 1, borderColor: colors.line }}>
              <Pip size={220} live />
            </View>
            <Text style={{ fontSize: 36, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>Meet Pip</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.sub, textAlign: 'center' }}>
              Your pink axolotl keeps a quiet pond. Each sip fills it a little more.
            </Text>
          </View>
        )}

        {step === 1 && (
          <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
            <Pip size={100} />
            <Text style={{ fontSize: 30, fontWeight: '800', color: colors.ink }}>Set your goal</Text>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.sub }}>Weight and activity set a starting estimate. It is a general guide, not medical advice.</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Less weight" onPress={() => setWeight(weightKg - 1)} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line }}>
                <Text style={{ fontSize: 34, fontWeight: '800', color: colors.blue }}>−</Text>
              </Pressable>
              <View style={{ minWidth: 140, alignItems: 'center', backgroundColor: colors.card, borderRadius: 28, paddingVertical: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line }}>
                <Text style={{ fontSize: 48, fontWeight: '800', color: colors.blue }}>{weightKg}</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.sub }}>kg</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="More weight" onPress={() => setWeight(weightKg + 1)} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34, fontWeight: '800', color: colors.onPrimary }}>+</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {ACTIVITIES.map((a) => {
                const selected = activity === a.id;
                return (
                  <Pressable
                    key={a.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${a.label}. ${a.hint}`}
                    accessibilityState={{ selected }}
                    onPress={() => pickActivity(a.id)}
                    style={{ flex: 1, minHeight: 72, borderRadius: 18, padding: 10, backgroundColor: selected ? colors.blueSoft : colors.card, borderWidth: 2, borderColor: selected ? colors.blue : colors.line, justifyContent: 'center' }}
                  >
                    <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 14 }}>{a.label}</Text>
                    <Text style={{ fontWeight: '600', color: colors.sub, fontSize: 11 }}>{a.hint}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 18, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.line }}>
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
            <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderWidth: 1, borderColor: colors.line }}>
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
