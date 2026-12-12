import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Switch, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip } from '../ui/Pip';
import { PondHero } from '../ui/PondHero';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { cardShadow, fonts, space, type, useTheme } from '../ui/theme';
import { baseGoalMl, type Activity } from '../logic/hydration';
import { useStore } from '../store';
import { enableReminders } from '../reminders';
import { track } from '../analytics';

const ACTIVITIES: { id: Activity; label: string; hint: string }[] = [
  { id: 'low', label: 'Light', hint: 'Mostly sitting' },
  { id: 'moderate', label: 'Active', hint: 'Walks or light workouts' },
  { id: 'high', label: 'Very active', hint: 'Hard training days' },
];

export function Onboarding() {
  const { colors } = useTheme();
  useEffect(() => { void track('onboarding_start'); }, []);
  const { width, height } = useWindowDimensions();
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [weightKg, setWeightKg] = useState(state.profile.weightKg);
  const [activity, setActivity] = useState<Activity>(state.profile.activity);
  const [reminders, setReminders] = useState(true);
  const [saving, setSaving] = useState(false);
  const profile = state.profile;
  const goal = baseGoalMl({ weightKg, activity });
  const heroWidth = width - space.screen * 2;
  const heroH = Math.round(Math.min(step === 0 ? 420 : 260, height * (step === 0 ? 0.46 : 0.28)));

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
    void track('onboarding_complete');
    update({
      onboarded: true,
      remindersOn: on,
      petName: 'Pip',
      profile: { ...profile, weightKg, activity },
    });
    setSaving(false);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ height: 48, paddingHorizontal: space.screen, flexDirection: 'row', alignItems: 'center' }}>
        {step > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setStep(0)} hitSlop={8}
            style={[{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }, cardShadow(colors)]}>
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Icon name="chevron" size={18} color={colors.ink} strokeWidth={2.4} />
            </View>
          </Pressable>
        )}
      </View>

      <View style={{ flex: 1, paddingHorizontal: space.screen, gap: space.md, justifyContent: 'center' }}>
        <PondHero progress={step === 0 ? 0.55 : 0.35} width={heroWidth} height={heroH}>
          <Pip size={Math.round(heroH * 0.78)} mood={step === 0 ? 'happy' : 'happy'} live />
        </PondHero>

        {step === 0 ? (
          <View style={{ gap: space.sm, alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink, textAlign: 'center' }}>Meet Pip</Text>
            <Text style={{ ...type.body, color: colors.sub, textAlign: 'center', lineHeight: 24 }}>
              Your pink axolotl lives in a little pond. Every sip you log fills it up.
            </Text>
          </View>
        ) : (
          <View style={{ gap: space.md }}>
            <View style={{ gap: 4 }}>
              <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink }}>Your daily goal</Text>
              <Text style={{ ...type.body, color: colors.sub, lineHeight: 22 }}>Weight and activity set a starting estimate. A general guide, not medical advice.</Text>
            </View>
            <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Less weight" onPress={() => setWeight(weightKg - 1)} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 26, fontFamily: fonts.bold, color: colors.blue }}>−</Text>
              </Pressable>
              <View accessible accessibilityLabel={`${weightKg} kilograms, ${goal} milliliters a day`} style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 34, fontFamily: fonts.extra, color: colors.ink, fontVariant: ['tabular-nums'] }}>{`${weightKg} kg`}</Text>
                <Text style={{ ...type.subhead, color: colors.blue }}>{`${goal.toLocaleString()} ml a day`}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="More weight" onPress={() => setWeight(weightKg + 1)} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 26, fontFamily: fonts.bold, color: colors.onPrimary }}>+</Text>
              </Pressable>
            </Card>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {ACTIVITIES.map((a) => {
                const selected = activity === a.id;
                return (
                  <Pressable
                    key={a.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${a.label}. ${a.hint}`}
                    accessibilityState={{ selected }}
                    onPress={() => pickActivity(a.id)}
                    style={[{ flex: 1, minHeight: 72, borderRadius: 18, padding: 10, backgroundColor: colors.card, borderWidth: 2, borderColor: selected ? colors.blue : 'transparent', justifyContent: 'center', gap: 2 }, cardShadow(colors)]}
                  >
                    <Text style={{ ...type.subhead, color: selected ? colors.blue : colors.ink }}>{a.label}</Text>
                    <Text style={{ ...type.caption, color: colors.sub }}>{a.hint}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.apricot, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="bell" size={20} color={colors.onPrimary} />
              </View>
              <Text style={{ ...type.body, fontFamily: fonts.bold, color: colors.ink, flex: 1 }}>Remind me to sip</Text>
              <Switch accessibilityLabel="Gentle reminders" value={reminders} onValueChange={setReminders} trackColor={{ false: colors.line, true: colors.blue }} thumbColor={colors.onPrimary} />
            </Card>
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: space.screen, paddingBottom: space.sm, gap: space.md }}>
        <View accessible accessibilityLabel={`Step ${step + 1} of 2`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {[0, 1].map((i) => (
            <View key={i} style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? colors.blue : colors.line }} />
          ))}
        </View>
        <Button
          label={step === 0 ? 'Continue' : 'Start sipping'}
          block
          disabled={saving}
          onPress={() => {
            if (step === 0) { setStep(1); return; }
            void finish();
          }}
        />
      </View>
    </Screen>
  );
}
