import React, { useState } from 'react';
import { Alert, Pressable, Switch, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip, type PipMood } from '../ui/Pip';
import { PondHero } from '../ui/PondHero';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { cardShadow, space, type, useTheme } from '../ui/theme';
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
  const { width, height } = useWindowDimensions();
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

  const heroWidth = width - space.screen * 2;
  const tall = Math.round(Math.min(460, height * 0.48));
  const short = Math.round(Math.min(300, height * 0.3));
  const scenes: { title: string; body: string; hero: number; progress: number; mood: PipMood; gear?: string[] }[] = [
    { title: 'Meet Pip', body: 'Your pink axolotl lives in a little pond. Every sip you log fills it up.', hero: tall, progress: 0.55, mood: 'happy' },
    { title: 'Your daily goal', body: 'Weight and activity set a starting estimate. A general guide, not medical advice.', hero: short, progress: 0.35, mood: 'happy' },
    { title: 'Gentle reminders', body: 'A few friendly nudges between waking and bedtime. Nothing after hours.', hero: tall, progress: 0.3, mood: 'sleepy' },
    { title: 'You’re all set', body: `${goal.toLocaleString()} ml a day keeps Pip happy. ${reminders ? 'Pip will nudge you gently.' : 'Reminders stay off until you want them.'}`, hero: tall, progress: 0.85, mood: 'thrilled' },
  ];
  const scene = scenes[step];

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ height: 52, paddingHorizontal: space.screen, flexDirection: 'row', alignItems: 'center' }}>
        {step > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setStep(step - 1)} hitSlop={8}
            style={[{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }, cardShadow(colors)]}>
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Icon name="chevron" size={18} color={colors.ink} strokeWidth={2.4} />
            </View>
          </Pressable>
        )}
      </View>

      <View style={{ flex: 1, paddingHorizontal: space.screen, gap: space.lg, justifyContent: 'center' }}>
        <PondHero progress={scene.progress} width={heroWidth} height={scene.hero}>
          <Pip size={Math.round(scene.hero * (step === 1 ? 0.72 : 0.66))} mood={scene.mood} live />
        </PondHero>

        <View style={{ gap: space.sm }}>
          <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink, textAlign: step === 1 ? 'left' : 'center' }}>{scene.title}</Text>
          <Text style={{ ...type.body, color: colors.sub, textAlign: step === 1 ? 'left' : 'center', lineHeight: 24 }}>{scene.body}</Text>
        </View>

        {step === 1 && (
          <View style={{ gap: space.md }}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Less weight" onPress={() => setWeight(weightKg - 1)} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 26, fontWeight: '600', color: colors.blue }}>−</Text>
              </Pressable>
              <View accessible accessibilityLabel={`${weightKg} kilograms, ${goal} milliliters a day`} style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 34, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] }}>{`${weightKg} kg`}</Text>
                <Text style={{ ...type.subhead, fontWeight: '600', color: colors.blue }}>{`${goal.toLocaleString()} ml a day`}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="More weight" onPress={() => setWeight(weightKg + 1)} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 26, fontWeight: '600', color: colors.onPrimary }}>+</Text>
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
                    style={[{ flex: 1, minHeight: 76, borderRadius: 18, padding: 12, backgroundColor: colors.card, borderWidth: 2, borderColor: selected ? colors.blue : 'transparent', justifyContent: 'center', gap: 2 }, cardShadow(colors)]}
                  >
                    <Text style={{ ...type.subhead, fontWeight: '600', color: selected ? colors.blue : colors.ink }}>{a.label}</Text>
                    <Text style={{ ...type.caption, color: colors.sub }}>{a.hint}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {step === 2 && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.apricot, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="bell" size={20} color={colors.onPrimary} />
            </View>
            <Text style={{ ...type.body, fontWeight: '600', color: colors.ink, flex: 1 }}>Remind me to sip</Text>
            <Switch accessibilityLabel="Gentle reminders" value={reminders} onValueChange={setReminders} trackColor={{ false: colors.line, true: colors.blue }} thumbColor={colors.onPrimary} />
          </Card>
        )}
      </View>

      <View style={{ paddingHorizontal: space.screen, paddingBottom: space.sm, gap: space.md }}>
        <View accessible accessibilityLabel={`Step ${step + 1} of ${STEPS}`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {Array.from({ length: STEPS }, (_, index) => (
            <View key={index} style={{ width: index === step ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: index === step ? colors.blue : colors.line }} />
          ))}
        </View>
        <Button
          label={step === 3 ? 'Start sipping' : 'Continue'}
          block
          disabled={saving}
          onPress={() => {
            if (step >= STEPS - 1) { void finish(); return; }
            setStep(step + 1);
          }}
        />
      </View>
    </Screen>
  );
}
