import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pip } from '../ui/Pip';
import { Button } from '../ui/Button';
import { C } from '../ui/theme';
import { PIPS, WeightUnit, baseGoalMl, kgToLb, lbToKg, reminderCountFor, HOT_CLIMATE_BONUS_ML } from '../logic/hydration';
import { Alcohol, Caffeine, Climate, CompanionQuiz, Exercise, Nature, WaterNow, WorkType, activityFromWork, climateIsHot, pickCompanion } from '../logic/companion';
import { useStore } from '../store';
import { enableReminders } from '../reminders';
import { linkPushIdentity, setPushConsent } from '../push';
import { setAttributes, showPaywall } from '../purchases';

/** Real number of onboarding screens shown on first launch (the paywall follows the last one). */
export const ONBOARDING_SCREENS = 10;

type Opt<T extends string> = { id: T; label: string; hint?: string };

const NATURES: Opt<Nature>[] = [
  { id: 'calm', label: 'Calm', hint: 'Easy-going, I like a slow pace' },
  { id: 'busy', label: 'Busy', hint: 'Always juggling something' },
  { id: 'playful', label: 'Playful', hint: 'Up for fun and new things' },
  { id: 'focused', label: 'Focused', hint: 'Heads-down, I like getting things done' },
  { id: 'social', label: 'Social', hint: 'Happiest around people' },
];
const WORKS: Opt<WorkType>[] = [
  { id: 'desk', label: 'At a desk', hint: 'Office, study or remote work' },
  { id: 'on_feet', label: 'On my feet', hint: 'Shop, school, care or hospitality' },
  { id: 'outdoor', label: 'Outdoors', hint: 'Out in the weather most of the day' },
  { id: 'physical', label: 'Physical job', hint: 'Lifting, building or training' },
];
const WATER_NOW: Opt<WaterNow>[] = [
  { id: 'low', label: 'Less than 3 glasses' },
  { id: 'some', label: '3–5 glasses' },
  { id: 'enough', label: '6–8 glasses' },
  { id: 'lots', label: 'More than 8 glasses' },
];
const ALCOHOL: Opt<Alcohol>[] = [
  { id: 'never', label: 'Never' },
  { id: 'sometimes', label: 'Sometimes' },
  { id: 'often', label: 'Often' },
];
const CAFFEINE: Opt<Caffeine>[] = [
  { id: 'none', label: 'None' },
  { id: 'some', label: 'Some', hint: '1–2 cups a day' },
  { id: 'lots', label: 'Lots', hint: '3+ cups a day' },
];
const EXERCISE: Opt<Exercise>[] = [
  { id: 'rare', label: 'Rarely' },
  { id: 'weekly', label: 'A few times a week' },
  { id: 'daily', label: 'Most days' },
];
const CLIMATES: Opt<Climate>[] = [
  { id: 'cool', label: 'Cool' },
  { id: 'mild', label: 'Mild' },
  { id: 'hot', label: 'Hot', hint: `Adds about ${HOT_CLIMATE_BONUS_ML} ml` },
];
const CUPS = [150, 250, 350, 500, 750];
const cupHint = (ml: number) => (ml <= 150 ? 'Small cup' : ml <= 250 ? 'Glass' : ml <= 350 ? 'Mug' : ml <= 500 ? 'Bottle' : 'Big bottle');

const hourLabel = (h: number) => `${((h + 11) % 12) + 1}${h % 24 < 12 ? ' am' : ' pm'}`;

function Stepper({ label, value, display, onChange, min, max, step = 1 }: { label: string; value: number; display: string; onChange: (n: number) => void; min: number; max: number; step?: number }) {
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} onPress={() => onChange(Math.max(min, value - step))} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.blue, fontSize: 28, fontWeight: '800' }}>−</Text>
      </Pressable>
      <Text accessibilityLabel={`${label}: ${display}`} style={{ flex: 1, textAlign: 'center', color: C.ink, fontWeight: '800', fontSize: 34 }}>{display}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} onPress={() => onChange(Math.min(max, value + step))} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.blue, fontSize: 28, fontWeight: '800' }}>+</Text>
      </Pressable>
    </View>
  );
}

function Chip({ label, hint, selected, onPress, wide }: { label: string; hint?: string; selected: boolean; onPress: () => void; wide?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={hint ? `${label}. ${hint}` : label} onPress={onPress}
      style={{ paddingHorizontal: 18, paddingVertical: 14, minHeight: 56, borderRadius: 24, justifyContent: 'center', backgroundColor: selected ? C.blue : C.card, borderWidth: 2, borderColor: selected ? C.blue : C.line, alignSelf: wide ? 'stretch' : 'auto' }}>
      <Text style={{ fontWeight: '800', fontSize: 17, color: selected ? '#fff' : C.ink }}>{label}</Text>
      {hint ? <Text style={{ fontWeight: '600', fontSize: 14, color: selected ? '#E4F3FF' : C.sub, marginTop: 2 }}>{hint}</Text> : null}
    </Pressable>
  );
}

function Title({ children, sub }: { children: string; sub?: string }) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ fontSize: 30, fontWeight: '800', color: C.ink }}>{children}</Text>
      {sub ? <Text style={{ fontSize: 16, color: C.sub, fontWeight: '600' }}>{sub}</Text> : null}
    </View>
  );
}

function Label({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 6 }}>{children}</Text>;
}

/** One-choice chip group. */
function Choices<T extends string>({ options, value, onChoose, wide = true }: { options: Opt<T>[]; value: T | undefined; onChoose: (v: T) => void; wide?: boolean }) {
  return (
    <View style={wide ? { gap: 10 } : { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {options.map((o) => (
        <Chip key={o.id} label={o.label} hint={o.hint} selected={value === o.id} onPress={() => onChoose(o.id)} wide={wide} />
      ))}
    </View>
  );
}

export function Onboarding({ onPro }: { onPro?: () => void }) {
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [sipped, setSipped] = useState(false);
  const [name, setName] = useState(state.displayName);
  const [wantsReminders, setWantsReminders] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const p = state.profile;
  const unit: WeightUnit = p.weightUnit ?? 'kg';
  const hot = p.hotClimate ?? false;
  const cup = p.cupMl ?? 250;
  const goal = baseGoalMl(p);
  const first = name.trim().split(/\s+/)[0] ?? '';
  const setProfile = (patch: Partial<typeof p>) => update({ profile: { ...p, ...patch } });
  const next = () => setStep((s) => Math.min(ONBOARDING_SCREENS - 1, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  // The quiz that picks the pond buddy. Gaps fall back to neutral answers.
  const quiz: CompanionQuiz = {
    nature: p.nature ?? 'calm',
    work: p.work ?? 'on_feet',
    wakeHour: p.wakeHour,
    sleepHour: p.sleepHour,
    waterNow: p.waterNow ?? 'some',
    alcohol: p.alcohol ?? 'sometimes',
    caffeine: p.caffeine ?? 'some',
    exercise: p.exercise ?? 'weekly',
    climate: p.climate ?? (hot ? 'hot' : 'mild'),
  };
  const buddy = pickCompanion(quiz);
  const reveal = step === ONBOARDING_SCREENS - 1;

  // Record the reveal as soon as it is shown (onboarded stays false until after the paywall).
  useEffect(() => {
    if (reveal) update({ companionId: buddy.id, displayName: name.trim() });
  }, [reveal, buddy.id, name, update]);

  const chooseReminders = async (yes: boolean) => {
    setWantsReminders(yes);
    setBusy(true);
    let on = false;
    try {
      // Consent comes first: OneSignal stays silent unless the user said yes here.
      await setPushConsent(yes);
      if (yes) {
        if (state.circleToken) await linkPushIdentity(state.circleToken);
        on = await enableReminders(p.wakeHour, p.sleepHour, goal);
        if (!on) Alert.alert('Reminders are off', 'You can turn them on any time in Settings.');
      }
    } catch { /* never block onboarding */ }
    update({ remindersOn: on });
    setBusy(false);
    next();
  };

  const finish = async () => {
    setBusy(true);
    update({ companionId: buddy.id, displayName: name.trim() });
    setAttributes({
      goal_ml: String(goal),
      reminders_on: String(state.remindersOn),
      activity: p.activity,
      hot_climate: String(hot),
      companion: buddy.id,
      nature: p.nature ?? null,
      work: p.work ?? null,
      water_now: p.waterNow ?? null,
      exercise: p.exercise ?? null,
      climate: p.climate ?? null,
    });
    // Full-screen paywall right after the last question; the user can close it.
    const r = await showPaywall();
    if (r === 'purchased') onPro?.();
    update({ onboarded: true, displayName: name.trim(), companionId: buddy.id });
    setBusy(false);
  };

  const canContinue =
    step === 1 ? first.length > 0 :
    step === 2 ? !!p.nature :
    step === 3 ? !!p.work :
    step === 5 ? !!p.waterNow :
    step === 6 ? !!p.alcohol && !!p.caffeine :
    step === 7 ? !!p.exercise && !!p.climate :
    true;

  const workLabel = WORKS.find((w) => w.id === p.work)?.label ?? '';
  const climateLabel = CLIMATES.find((c) => c.id === p.climate)?.label.toLowerCase() ?? (hot ? 'hot' : '');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.sky }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: 24, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {step > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ fontWeight: '800', fontSize: 17, color: C.blue }}>Back</Text>
            </Pressable>
          ) : <View style={{ minWidth: 44, minHeight: 44 }} />}
          <View accessibilityLabel={`Step ${step + 1} of ${ONBOARDING_SCREENS}`} style={{ flex: 1, flexDirection: 'row', gap: 5 }}>
            {Array.from({ length: ONBOARDING_SCREENS }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= step ? C.blue : C.blueSoft }} />
            ))}
          </View>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 18, flexGrow: 1 }}>
          {step === 0 && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingTop: 20 }}>
              <Pip def={PIPS[0]} size={190} cheer={sipped} live sipKey={sipped ? 1 : 0} />
              <Text accessibilityRole="header" style={{ fontSize: 34, fontWeight: '800', color: C.ink, textAlign: 'center' }}>Meet Pip</Text>
              <Text style={{ fontSize: 18, color: C.sub, textAlign: 'center', fontWeight: '600' }}>Pip hosts Pondly. Every sip fills the pond. Try one.</Text>
              {!sipped ? (
                <Button label="Sip 250 ml" onPress={() => setSipped(true)} style={{ alignSelf: 'stretch' }} />
              ) : (
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.blue, textAlign: 'center' }}>Nice. Next, let&apos;s find YOUR pond buddy.</Text>
              )}
            </View>
          )}

          {step === 1 && (
            <>
              <Title sub="Your pond buddy will greet you by name.">What should we call you?</Title>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your first name"
                placeholderTextColor={C.sub}
                autoFocus
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={30}
                returnKeyType="next"
                onSubmitEditing={() => first && next()}
                accessibilityLabel="Your first name"
                style={{ backgroundColor: C.card, borderRadius: 24, paddingHorizontal: 20, minHeight: 64, fontSize: 22, color: C.ink, fontFamily: 'Nunito_700Bold', borderWidth: 2, borderColor: C.line }}
              />
            </>
          )}

          {step === 2 && (
            <>
              <Title sub="Pick the one that sounds most like you.">{first ? `What are you like, ${first}?` : 'What are you like?'}</Title>
              <Choices options={NATURES} value={p.nature} onChoose={(nature) => setProfile({ nature })} />
            </>
          )}

          {step === 3 && (
            <>
              <Title sub="Moving more means you lose more water.">What is a normal work day?</Title>
              <Choices options={WORKS} value={p.work} onChoose={(work) => setProfile({ work, activity: activityFromWork(work) })} />
            </>
          )}

          {step === 4 && (
            <>
              <Title sub="Pondly never nudges you before you're up, and stops before bedtime.">When do you wake up and sleep?</Title>
              <Label>Wake up</Label>
              <Stepper label="Wake time" value={p.wakeHour} display={hourLabel(p.wakeHour)} min={4} max={12} onChange={(n) => setProfile({ wakeHour: n })} />
              <Label>Go to sleep</Label>
              <Stepper label="Sleep time" value={p.sleepHour < 12 ? p.sleepHour + 24 : p.sleepHour} display={hourLabel(p.sleepHour)} min={19} max={26} onChange={(n) => setProfile({ sleepHour: n % 24 })} />
            </>
          )}

          {step === 5 && (
            <>
              <Title sub="Your weight sets the base of your daily goal.">Your weight and water today</Title>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                  <View key={u} style={{ flex: 1 }}><Chip label={u === 'kg' ? 'Kilograms' : 'Pounds'} selected={unit === u} onPress={() => setProfile({ weightUnit: u })} wide /></View>
                ))}
              </View>
              {unit === 'kg' ? (
                <Stepper label="Weight" value={p.weightKg} display={`${p.weightKg} kg`} min={30} max={200} onChange={(n) => setProfile({ weightKg: n })} />
              ) : (
                <Stepper label="Weight" value={kgToLb(p.weightKg)} display={`${kgToLb(p.weightKg)} lb`} min={66} max={440} step={2} onChange={(n) => setProfile({ weightKg: lbToKg(n) })} />
              )}
              <Label>How much water do you drink on a usual day?</Label>
              <Choices options={WATER_NOW} value={p.waterNow} onChoose={(waterNow) => setProfile({ waterNow })} />
            </>
          )}

          {step === 6 && (
            <>
              <Title sub="No judgement. It just helps your buddy know when to check in.">Drinks besides water</Title>
              <Label>Alcohol</Label>
              <Choices options={ALCOHOL} value={p.alcohol} onChoose={(alcohol) => setProfile({ alcohol })} wide={false} />
              <Label>Coffee, tea or energy drinks</Label>
              <Choices options={CAFFEINE} value={p.caffeine} onChoose={(caffeine) => setProfile({ caffeine })} wide={false} />
            </>
          )}

          {step === 7 && (
            <>
              <Title sub="The Thirst Forecast can also adjust for today's weather.">Workouts, weather and cup</Title>
              <Label>How often do you work out?</Label>
              <Choices options={EXERCISE} value={p.exercise} onChoose={(exercise) => setProfile({ exercise })} wide={false} />
              <Label>Where you live is usually</Label>
              <Choices options={CLIMATES} value={p.climate} onChoose={(climate) => setProfile({ climate, hotClimate: climateIsHot(climate) })} wide={false} />
              <Label>What do you usually drink from?</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {CUPS.map((ml) => (
                  <Chip key={ml} label={`${ml} ml`} hint={cupHint(ml)} selected={cup === ml} onPress={() => setProfile({ cupMl: ml })} />
                ))}
              </View>
            </>
          )}

          {step === 8 && (
            <View style={{ flex: 1, gap: 18 }}>
              <Title sub={`Gentle nudges between ${hourLabel(p.wakeHour)} and ${hourLabel(p.sleepHour)}, about ${reminderCountFor(goal)} a day, plus nudges from friends in your Circle. You can change this any time in Settings.`}>Get reminders?</Title>
              <View style={{ alignItems: 'center' }}><Pip def={PIPS[0]} size={150} live /></View>
              <Button label="Yes, remind me" disabled={busy} onPress={() => chooseReminders(true)} />
              <Button label="No thanks" kind="ghost" disabled={busy} onPress={() => chooseReminders(false)} />
            </View>
          )}

          {step === 9 && (
            <View style={{ flex: 1, alignItems: 'center', gap: 14, paddingTop: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.sub, textAlign: 'center' }}>{first ? `${first}, your pond buddy is` : 'Your pond buddy is'}</Text>
              <Pip companion={buddy} size={220} vitality={85} cheer live />
              <Text accessibilityRole="header" style={{ fontSize: 36, fontWeight: '800', color: C.ink, textAlign: 'center' }}>{buddy.name}</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: C.blue, textAlign: 'center', marginTop: -8 }}>{buddy.title.charAt(0).toUpperCase() + buddy.title.slice(1)}</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: C.sub, textAlign: 'center' }}>{buddy.blurb}</Text>
              <View style={{ backgroundColor: C.card, borderRadius: 28, padding: 22, alignSelf: 'stretch', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: C.sub }}>DAILY GOAL</Text>
                <Text style={{ fontSize: 48, fontWeight: '800', color: C.blue }}>{goal.toLocaleString()} ml</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.sub, textAlign: 'center' }}>
                  {[unit === 'kg' ? `${p.weightKg} kg` : `${kgToLb(p.weightKg)} lb`, workLabel.toLowerCase(), climateLabel ? `${climateLabel} climate` : ''].filter(Boolean).join(' · ')}
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.sub, textAlign: 'center' }}>
                  {`About ${Math.ceil(goal / cup)} × ${cup} ml · ${wantsReminders && state.remindersOn ? `${reminderCountFor(goal)} reminders, ${hourLabel(p.wakeHour)} to ${hourLabel(p.sleepHour)}` : 'reminders off'}`}
                </Text>
              </View>
              <Button label="Start my plan" disabled={busy} onPress={finish} style={{ alignSelf: 'stretch' }} />
            </View>
          )}

          {step !== 8 && step !== 9 && (step !== 0 || sipped) && (
            <Button label="Continue" disabled={!canContinue} onPress={next} style={{ marginTop: 'auto' }} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
