import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Switch, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip } from '../ui/Pip';
import { PondHero } from '../ui/PondHero';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Icon, type IconName } from '../ui/Icon';
import { cardShadow, fonts, space, type, useTheme } from '../ui/theme';
import { baseGoalMl, dayKey, type Activity } from '../logic/hydration';
import { useStore } from '../store';
import { enableReminders } from '../reminders';
import { onboardingStepEvent, track } from '../analytics';
import { screenshotShot } from '../screenshotMode';
import { Paywall } from './Paywall';
import { ANDROID_NO_PAYWALL } from '../androidFree';

const ACTIVITIES: { id: Activity; label: string; hint: string }[] = [
  { id: 'low', label: 'Light', hint: 'Mostly sitting' },
  { id: 'moderate', label: 'Active', hint: 'Walks or light workouts' },
  { id: 'high', label: 'Very active', hint: 'Hard training days' },
];

const CLIMATES: { id: string; label: string; hint: string; icon: IconName }[] = [
  { id: 'cool', label: 'Cool', hint: 'Under ~18°C', icon: 'drop' },
  { id: 'mild', label: 'Mild', hint: 'About 18–26°C', icon: 'sun' },
  { id: 'hot', label: 'Hot', hint: 'Often above 26°C', icon: 'flame' },
];

/** Content steps before the final paywall (0–8). Paywall is step 9 → 10 screens total. */
const CONTENT_STEPS = 9;
const PAYWALL_STEP = 9;
/** Android has no onboarding paywall, so it shows one fewer step. */
const TOTAL_STEPS = ANDROID_NO_PAYWALL ? CONTENT_STEPS : CONTENT_STEPS + 1;

function formatHour(h: number): string {
  const hr = ((h % 24) + 24) % 24;
  const suffix = hr >= 12 ? 'PM' : 'AM';
  const twelve = hr % 12 === 0 ? 12 : hr % 12;
  return `${twelve}:00 ${suffix}`;
}

function climateGoalBonus(climate: string): number {
  if (climate === 'hot') return 250;
  if (climate === 'cool') return -100;
  return 0;
}

export function Onboarding() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const { state, update } = useStore();
  const shot = screenshotShot();
  const initialStep = (() => {
    if (!shot?.startsWith('onboarding-')) return 0;
    if (shot === 'onboarding-paywall') return PAYWALL_STEP;
    const n = Number(shot.replace('onboarding-', ''));
    return Number.isFinite(n) ? Math.min(PAYWALL_STEP, Math.max(0, n)) : 0;
  })();
  const [step, setStep] = useState(initialStep);
  const [weightKg, setWeightKg] = useState(state.profile.weightKg);
  const [activity, setActivity] = useState<Activity>(state.profile.activity);
  const [wakeHour, setWakeHour] = useState(state.profile.wakeHour);
  const [sleepHour, setSleepHour] = useState(state.profile.sleepHour);
  const [climate, setClimate] = useState(state.answers.climate || 'mild');
  const [reminders, setReminders] = useState(true);
  const [saving, setSaving] = useState(false);

  const profile = state.profile;
  const base = baseGoalMl({ weightKg, activity });
  const goal = Math.max(1500, Math.min(5000, base + climateGoalBonus(climate)));
  const heroWidth = width - space.screen * 2;
  const heroH = Math.round(Math.min(step <= 1 ? 360 : 220, height * (step <= 1 ? 0.4 : 0.24)));

  useEffect(() => {
    void track('onboarding_start');
  }, []);

  useEffect(() => {
    void track(onboardingStepEvent(step));
  }, [step]);

  const patchProfile = (extra: Partial<typeof profile> = {}) => {
    update({
      profile: { ...profile, weightKg, activity, wakeHour, sleepHour, ...extra },
      answers: { ...state.answers, climate },
    });
  };

  const finish = async () => {
    if (saving) return;
    setSaving(true);
    let on = false;
    if (reminders) {
      on = await enableReminders(wakeHour, sleepHour, goal, state.log);
      if (!on) Alert.alert('Reminders are off', 'You can turn them on any time in Settings.');
    }
    void track('onboarding_complete');
    const today = dayKey(new Date());
    update({
      onboarded: true,
      remindersOn: on,
      petName: 'Pip',
      profile: { ...profile, weightKg, activity, wakeHour, sleepHour },
      answers: { ...state.answers, climate },
      goals: { ...state.goals, [today]: goal },
    });
    setSaving(false);
  };

  if (step === PAYWALL_STEP && ANDROID_NO_PAYWALL) {
    // Android: onboarding ends straight into the app (all features free) — no paywall screen.
    void finish();
    setStep(CONTENT_STEPS - 1);
    return null;
  }

  if (step === PAYWALL_STEP) {
    return (
      <Paywall
        placement="onboarding"
        onClose={() => { void finish(); }}
        onPro={() => { void finish(); }}
      />
    );
  }

  const goNext = () => {
    patchProfile();
    setStep((s) => Math.min(PAYWALL_STEP, s + 1));
  };

  const goBack = () => setStep((s) => Math.max(0, s - 1));

  const hourStepper = (
    label: string,
    value: number,
    onChange: (h: number) => void,
    a11y: string,
  ) => (
    <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Earlier ${a11y}`} onPress={() => onChange((value + 23) % 24)}
        style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 26, fontFamily: fonts.bold, color: colors.blue }}>−</Text>
      </Pressable>
      <View accessible accessibilityLabel={`${label} ${formatHour(value)}`} style={{ alignItems: 'center' }}>
        <Text style={{ ...type.caption, color: colors.sub }}>{label}</Text>
        <Text style={{ fontSize: 28, fontFamily: fonts.extra, color: colors.ink }}>{formatHour(value)}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Later ${a11y}`} onPress={() => onChange((value + 1) % 24)}
        style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 26, fontFamily: fonts.bold, color: colors.onPrimary }}>+</Text>
      </Pressable>
    </Card>
  );

  let body: React.ReactNode = null;
  let title = '';
  let subtitle = '';
  let cta = 'Continue';

  if (step === 0) {
    title = 'Meet Pip';
    subtitle = 'Your pink axolotl lives in a little pond. Every sip you log fills it up.';
    cta = 'Get started';
  } else if (step === 1) {
    title = 'Stay kindly hydrated';
    subtitle = 'Gentle goals, soft reminders, and a pond that celebrates every sip — not a guilt trip.';
    cta = 'Personalize';
  } else if (step === 2) {
    title = 'Your weight';
    subtitle = 'Used only to estimate a starting water goal. A general guide, not medical advice.';
    body = (
      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Less weight" onPress={() => setWeightKg(Math.max(30, weightKg - 1))}
          style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26, fontFamily: fonts.bold, color: colors.blue }}>−</Text>
        </Pressable>
        <View accessible accessibilityLabel={`${weightKg} kilograms`} style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: 34, fontFamily: fonts.extra, color: colors.ink, fontVariant: ['tabular-nums'] }}>{`${weightKg} kg`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="More weight" onPress={() => setWeightKg(Math.min(200, weightKg + 1))}
          style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26, fontFamily: fonts.bold, color: colors.onPrimary }}>+</Text>
        </Pressable>
      </Card>
    );
  } else if (step === 3) {
    title = 'How active are you?';
    subtitle = 'Training days need a little more water.';
    body = (
      <View style={{ gap: space.sm }}>
        {ACTIVITIES.map((a) => {
          const selected = activity === a.id;
          return (
            <Pressable
              key={a.id}
              accessibilityRole="button"
              accessibilityLabel={`${a.label}. ${a.hint}`}
              accessibilityState={{ selected }}
              onPress={() => setActivity(a.id)}
              style={[{ minHeight: 64, borderRadius: 18, paddingHorizontal: 16, backgroundColor: colors.card, borderWidth: 2, borderColor: selected ? colors.blue : 'transparent', justifyContent: 'center', gap: 2 }, cardShadow(colors)]}
            >
              <Text style={{ ...type.headline, color: selected ? colors.blue : colors.ink }}>{a.label}</Text>
              <Text style={{ ...type.caption, color: colors.sub }}>{a.hint}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  } else if (step === 4) {
    title = 'When do you wake up?';
    subtitle = 'Reminders stay inside your day — never at 3 a.m.';
    body = hourStepper('Wake time', wakeHour, setWakeHour, 'wake time');
  } else if (step === 5) {
    title = 'When do you wind down?';
    subtitle = 'We’ll stop nudging before bedtime.';
    body = hourStepper('Sleep time', sleepHour, setSleepHour, 'sleep time');
  } else if (step === 6) {
    title = 'What’s your climate?';
    subtitle = 'Hotter days nudge the goal up a little.';
    body = (
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {CLIMATES.map((c) => {
          const selected = climate === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={`${c.label}. ${c.hint}`}
              accessibilityState={{ selected }}
              onPress={() => setClimate(c.id)}
              style={[{ flex: 1, minHeight: 96, borderRadius: 18, padding: 12, backgroundColor: colors.card, borderWidth: 2, borderColor: selected ? colors.blue : 'transparent', alignItems: 'center', justifyContent: 'center', gap: 6 }, cardShadow(colors)]}
            >
              <Icon name={c.icon} size={22} color={selected ? colors.blue : colors.sub} />
              <Text style={{ ...type.subhead, color: selected ? colors.blue : colors.ink }}>{c.label}</Text>
              <Text style={{ ...type.caption, color: colors.sub, textAlign: 'center' }}>{c.hint}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  } else if (step === 7) {
    title = 'Your daily goal';
    subtitle = 'A starting estimate from weight, activity, and climate. You can tweak it any time.';
    body = (
      <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
        <Icon name="target" size={28} color={colors.blue} />
        <Text style={{ fontSize: 40, fontFamily: fonts.extra, color: colors.ink, fontVariant: ['tabular-nums'] }}>{goal.toLocaleString()}</Text>
        <Text style={{ ...type.subhead, color: colors.blue }}>ml per day</Text>
      </Card>
    );
  } else if (step === 8) {
    title = 'Gentle reminders';
    subtitle = 'Two or three soft nudges a day while you’re awake — never spam.';
    cta = 'Continue';
    body = (
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.apricot, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="bell" size={20} color={colors.onPrimary} />
        </View>
        <Text style={{ ...type.body, fontFamily: fonts.bold, color: colors.ink, flex: 1 }}>Remind me to sip</Text>
        <Switch accessibilityLabel="Gentle reminders" value={reminders} onValueChange={setReminders} trackColor={{ false: colors.line, true: colors.blue }} thumbColor={colors.onPrimary} />
      </Card>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ height: 48, paddingHorizontal: space.screen, flexDirection: 'row', alignItems: 'center' }}>
        {step > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8}
            style={[{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }, cardShadow(colors)]}>
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Icon name="chevron" size={18} color={colors.ink} strokeWidth={2.4} />
            </View>
          </Pressable>
        )}
      </View>

      <View style={{ flex: 1, paddingHorizontal: space.screen, gap: space.md, justifyContent: 'center' }}>
        <PondHero progress={0.35 + step * 0.05} width={heroWidth} height={heroH}>
          <Pip size={Math.round(heroH * 0.78)} mood={step >= 7 ? 'thrilled' : 'happy'} live />
        </PondHero>

        <View style={{ gap: space.sm }}>
          <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink, textAlign: step <= 1 ? 'center' : 'left' }}>{title}</Text>
          <Text style={{ ...type.body, color: colors.sub, textAlign: step <= 1 ? 'center' : 'left', lineHeight: 24 }}>{subtitle}</Text>
        </View>
        {body}
      </View>

      <View style={{ paddingHorizontal: space.screen, paddingBottom: space.sm, gap: space.md }}>
        <View accessible accessibilityLabel={`Step ${step + 1} of ${TOTAL_STEPS}`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <View key={i} style={{ width: i === step ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === step ? colors.blue : colors.line }} />
          ))}
        </View>
        <Button
          label={cta}
          block
          disabled={saving}
          onPress={() => {
            if (step === 8 && ANDROID_NO_PAYWALL) {
              // Android: finish onboarding directly, no paywall.
              patchProfile();
              void finish();
              return;
            }
            if (step === 8) {
              // Show the paywall immediately — never await push permission / scheduling.
              patchProfile();
              setStep(PAYWALL_STEP);
              if (reminders) {
                void enableReminders(wakeHour, sleepHour, goal, state.log).then((on) => {
                  setReminders(on);
                  if (!on) Alert.alert('Reminders are off', 'You can turn them on any time in Settings.');
                });
              }
              return;
            }
            goNext();
          }}
        />
      </View>
    </Screen>
  );
}
