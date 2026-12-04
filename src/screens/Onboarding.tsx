import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../ui/Text';
import { Pip } from '../ui/Pip';
import { Button } from '../ui/Button';
import { useTheme } from '../ui/theme';
import { Activity, baseGoalMl, kgToLb, lbToKg } from '../logic/hydration';
import { useStore } from '../store';
import { enableReminders } from '../reminders';
import { setAttributes, showPaywall } from '../purchases';
import { setPushTags } from '../push';

/** 10 screens: intro, 8 questions, plan summary. The full-screen paywall opens right after the last one. */
export const ONBOARDING_SCREENS = 10;

const WHY = [
  { id: 'energy', label: 'More energy' },
  { id: 'skin', label: 'Clearer skin' },
  { id: 'fitness', label: 'Fitness and workouts' },
  { id: 'habit', label: 'Just build the habit' },
];
const ACTIVITY: { id: Activity; label: string; sub: string }[] = [
  { id: 'low', label: 'Mostly sitting', sub: 'Desk days, light walks' },
  { id: 'moderate', label: 'On my feet', sub: 'Walks, some workouts' },
  { id: 'high', label: 'Very active', sub: 'Daily training or physical work' },
];
const CUPS = [200, 250, 350, 500];
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h >= 12 ? 'PM' : 'AM'}`;

export function Onboarding({ onPro }: { onPro?: () => void }) {
  const { colors } = useTheme();
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(state.displayName ?? '');
  const [why, setWhy] = useState<string | null>(state.answers?.why || null);
  const [reminders, setReminders] = useState(true);
  const [busy, setBusy] = useState(false);
  const p = state.profile;
  const unit = p.weightUnit ?? 'kg';
  const hot = p.hotClimate ?? false;
  const cup = p.cupMl ?? 250;
  const goal = baseGoalMl(p);
  const first = name.trim().split(/\s+/)[0] ?? '';
  const setProfile = (patch: Partial<typeof p>) => update({ profile: { ...p, ...patch } });
  const back = () => setStep((s) => Math.max(0, s - 1));

  const shownWeight = unit === 'kg' ? p.weightKg : kgToLb(p.weightKg);
  const setWeight = (shown: number) => {
    const kg = unit === 'kg' ? shown : lbToKg(shown);
    setProfile({ weightKg: Math.min(200, Math.max(30, kg)) });
  };

  const canContinue = (step !== 1 || first.length > 0) && (step !== 2 || why !== null);

  const finish = async () => {
    setBusy(true);
    const answers = { ...(state.answers ?? {}), why: why ?? '', activity: p.activity, hot_climate: String(hot), cup_ml: String(cup) };
    try {
      setAttributes({ goal_ml: String(goal), activity: p.activity, hot_climate: String(hot), why: why ?? '' });
      setPushTags({ goal_ml: String(goal), why: why ?? '' });
    } catch { /* optional */ }
    // Full-screen paywall immediately after the last onboarding screen; the user can close it.
    const r = await showPaywall();
    if (r === 'purchased') onPro?.();
    update({ onboarded: true, displayName: name.trim(), petName: 'Pip', answers });
    setBusy(false);
  };

  const next = async () => {
    if (busy) return;
    if (step === 8) {
      setBusy(true);
      let on = false;
      try {
        if (reminders) {
          on = await enableReminders(p.wakeHour, p.sleepHour, goal, state.log);
          if (!on) Alert.alert('Reminders are off', 'You can turn them on any time in Settings.');
        }
      } catch { /* never block onboarding */ }
      update({ remindersOn: on });
      setBusy(false);
    }
    if (step < ONBOARDING_SCREENS - 1) { setStep(step + 1); return; }
    await finish();
  };

  const Choice = ({ selected, label, sub, onPress }: { selected: boolean; label: string; sub?: string; onPress: () => void }) => (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={{ backgroundColor: selected ? colors.blue : colors.card, borderRadius: 22, paddingVertical: 16, paddingHorizontal: 18, minHeight: 56, justifyContent: 'center' }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: selected ? colors.onPrimary : colors.ink }}>{label}</Text>
      {sub ? <Text style={{ fontSize: 14, fontWeight: '700', color: selected ? colors.onPrimary : colors.sub }}>{sub}</Text> : null}
    </Pressable>
  );
  const Stepper = ({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) => (
    <View style={{ backgroundColor: colors.card, borderRadius: 22, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: colors.ink }}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Less ${label}`} onPress={onMinus} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.blue }}>−</Text>
      </Pressable>
      <Text style={{ minWidth: 92, textAlign: 'center', fontSize: 18, fontWeight: '800', color: colors.ink }}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`More ${label}`} onPress={onPlus} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.onPrimary }}>+</Text>
      </Pressable>
    </View>
  );
  const Title = ({ children, sub }: { children: string; sub?: string }) => (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 30, fontWeight: '800', color: colors.ink }}>{children}</Text>
      {sub ? <Text style={{ fontSize: 16, fontWeight: '700', color: colors.sub }}>{sub}</Text> : null}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingTop: 8, height: 52 }}>
          {step > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink }}>‹</Text>
            </Pressable>
          )}
          <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: ONBOARDING_SCREENS }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= step ? colors.blue : colors.line }} />
            ))}
          </View>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16, justifyContent: 'center', gap: 16 }} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View style={{ alignItems: 'center', gap: 16 }}>
              <Pip size={230} live />
              <Text style={{ fontSize: 36, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>Meet Pip</Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.sub, textAlign: 'center' }}>Your penguin keeps a quiet pond. A few quick questions and Pip will build your daily plan.</Text>
            </View>
          )}

          {step === 1 && (
            <>
              <Pip size={110} />
              <Title sub="Pip will greet you by name.">What should Pip call you?</Title>
              <TextInput accessibilityLabel="Your first name" value={name} onChangeText={setName} placeholder="First name" placeholderTextColor={colors.sub} autoCapitalize="words" maxLength={30} returnKeyType="done"
                style={{ backgroundColor: colors.card, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 16, fontSize: 20, fontWeight: '800', color: colors.ink }} />
            </>
          )}

          {step === 2 && (
            <>
              <Title sub="Pick the one that matters most.">{first ? `Why water, ${first}?` : 'Why water?'}</Title>
              {WHY.map((w) => <Choice key={w.id} selected={why === w.id} label={w.label} onPress={() => setWhy(w.id)} />)}
            </>
          )}

          {step === 3 && (
            <>
              <Title sub="Weight gives a starting estimate. It is a general guide, not medical advice.">Your weight</Title>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {(['kg', 'lb'] as const).map((u) => (
                  <View key={u} style={{ flex: 1 }}><Choice selected={unit === u} label={u} onPress={() => setProfile({ weightUnit: u })} /></View>
                ))}
              </View>
              <Stepper label="Weight" value={`${shownWeight} ${unit}`} onMinus={() => setWeight(shownWeight - 1)} onPlus={() => setWeight(shownWeight + 1)} />
            </>
          )}

          {step === 4 && (
            <>
              <Title sub="Active days need more water.">How active are you?</Title>
              {ACTIVITY.map((a) => <Choice key={a.id} selected={p.activity === a.id} label={a.label} sub={a.sub} onPress={() => setProfile({ activity: a.id })} />)}
            </>
          )}

          {step === 5 && (
            <>
              <Title sub="Heat and sweat raise your goal a little.">Do you live somewhere hot or sweat a lot?</Title>
              <Choice selected={hot} label="Yes" onPress={() => setProfile({ hotClimate: true })} />
              <Choice selected={!hot} label="No" onPress={() => setProfile({ hotClimate: false })} />
            </>
          )}

          {step === 6 && (
            <>
              <Title sub="Pip only nudges you while you are awake.">Your day</Title>
              <Stepper label="Wake up" value={hourLabel(p.wakeHour)} onMinus={() => setProfile({ wakeHour: (p.wakeHour + 23) % 24 })} onPlus={() => setProfile({ wakeHour: (p.wakeHour + 1) % 24 })} />
              <Stepper label="Bedtime" value={hourLabel(p.sleepHour)} onMinus={() => setProfile({ sleepHour: (p.sleepHour + 23) % 24 })} onPlus={() => setProfile({ sleepHour: (p.sleepHour + 1) % 24 })} />
            </>
          )}

          {step === 7 && (
            <>
              <Title sub="This becomes your one-tap button on the Today screen.">Your usual glass or bottle</Title>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {CUPS.map((c) => (
                  <View key={c} style={{ width: '47%' }}><Choice selected={cup === c} label={`${c} ml`} onPress={() => setProfile({ cupMl: c })} /></View>
                ))}
              </View>
            </>
          )}

          {step === 8 && (
            <>
              <Pip size={120} />
              <Title sub="A few friendly nudges between when you wake and when you sleep. Nothing after hours.">Want gentle reminders?</Title>
              <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink, flex: 1 }}>Remind me to sip</Text>
                <Switch accessibilityLabel="Gentle reminders" value={reminders} onValueChange={setReminders} trackColor={{ false: colors.line, true: colors.blue }} thumbColor={colors.onPrimary} />
              </View>
            </>
          )}

          {step === 9 && (
            <View style={{ alignItems: 'center', gap: 14 }}>
              <Pip size={190} live />
              <Text style={{ fontSize: 32, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>{first ? `Your plan is ready, ${first}` : 'Your plan is ready'}</Text>
              <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 18, alignItems: 'center', gap: 4, alignSelf: 'stretch' }}>
                <Text style={{ fontSize: 44, fontWeight: '800', color: colors.blue }}>{`${goal.toLocaleString()} ml`}</Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: colors.sub }}>{`a day, about ${Math.max(1, Math.round(goal / cup))} of your ${cup} ml glasses`}</Text>
              </View>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.sub, textAlign: 'center' }}>
                {state.remindersOn ? `Pip will nudge you from ${hourLabel(p.wakeHour)} to ${hourLabel(p.sleepHour)}.` : 'Reminders stay off until you want them.'}
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={{ paddingHorizontal: 24, paddingBottom: 16 }}>
          <Button
            label={step === 0 ? 'Get started' : step === ONBOARDING_SCREENS - 1 ? 'Start my plan' : 'Continue'}
            disabled={busy || !canContinue}
            onPress={() => { void next(); }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
