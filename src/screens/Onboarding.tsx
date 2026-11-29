import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pip } from '../ui/Pip';
import { Button } from '../ui/Button';
import { C } from '../ui/theme';
import { PIPS, Activity, WeightUnit, baseGoalMl, kgToLb, lbToKg, reminderCountFor, HOT_CLIMATE_BONUS_ML } from '../logic/hydration';
import { useStore } from '../store';
import { enableReminders } from '../reminders';
import { setPushConsent } from '../push';
import { setAttributes, showPaywall } from '../purchases';

/** Real number of onboarding screens shown on first launch (the paywall follows the last one). */
export const ONBOARDING_SCREENS = 10;

const ACTIVITIES: { id: Activity; label: string; hint: string }[] = [
  { id: 'low', label: 'Mostly sitting', hint: 'Desk days, light walks' },
  { id: 'moderate', label: 'Some movement', hint: 'On my feet, a few workouts a week' },
  { id: 'high', label: 'Very active', hint: 'Daily training or a physical job' },
];
const CUPS = [150, 250, 350, 500, 750];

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
      <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink }}>{children}</Text>
      {sub ? <Text style={{ fontSize: 16, color: C.sub, fontWeight: '600' }}>{sub}</Text> : null}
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

  const chooseReminders = async (yes: boolean) => {
    setWantsReminders(yes);
    setBusy(true);
    let on = false;
    try {
      // Consent comes first: OneSignal stays silent unless the user said yes here.
      await setPushConsent(yes);
      if (yes) {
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
    setAttributes({ goal_ml: String(goal), reminders_on: String(state.remindersOn), activity: p.activity, hot_climate: String(hot) });
    // Full-screen paywall right after the last question; the user can close it.
    const r = await showPaywall();
    if (r === 'purchased') onPro?.();
    update({ onboarded: true, displayName: name.trim() });
    setBusy(false);
  };

  const canContinue = step !== 1 || first.length > 0;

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
              <Pip def={PIPS[0]} size={190} cheer={sipped} />
              <Text style={{ fontSize: 34, fontWeight: '800', color: C.ink, textAlign: 'center' }}>Meet Pip</Text>
              <Text style={{ fontSize: 18, color: C.sub, textAlign: 'center', fontWeight: '600' }}>Every sip fills Pip&apos;s pond. Try one.</Text>
              {!sipped ? (
                <Button label="Sip 250 ml" onPress={() => setSipped(true)} style={{ alignSelf: 'stretch' }} />
              ) : (
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.blue }}>Nice. Pip says thanks.</Text>
              )}
            </View>
          )}

          {step === 1 && (
            <>
              <Title sub="Pip likes to greet you by name.">What should we call you?</Title>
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
              <Title sub="Your body weight sets the base of your daily goal.">{first ? `How much do you weigh, ${first}?` : 'How much do you weigh?'}</Title>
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
            </>
          )}

          {step === 3 && (
            <>
              <Title sub="Moving more means you lose more water.">How active is a normal day?</Title>
              <View style={{ gap: 10 }}>
                {ACTIVITIES.map((a) => (
                  <Chip key={a.id} label={a.label} hint={a.hint} selected={p.activity === a.id} onPress={() => setProfile({ activity: a.id })} wide />
                ))}
              </View>
            </>
          )}

          {step === 4 && (
            <>
              <Title sub={`Heat and sweat add about ${HOT_CLIMATE_BONUS_ML} ml to your day. The Thirst Forecast can also adjust for today's weather.`}>Do you live somewhere hot?</Title>
              <View style={{ gap: 10 }}>
                <Chip label="Yes, it's often hot or I sweat a lot" selected={hot} onPress={() => setProfile({ hotClimate: true })} wide />
                <Chip label="No, mostly mild or cool" selected={!hot} onPress={() => setProfile({ hotClimate: false })} wide />
              </View>
            </>
          )}

          {step === 5 && (
            <>
              <Title sub="Pondly never nudges you before you're up.">When do you usually wake up?</Title>
              <Stepper label="Wake time" value={p.wakeHour} display={hourLabel(p.wakeHour)} min={4} max={12} onChange={(n) => setProfile({ wakeHour: n })} />
            </>
          )}

          {step === 6 && (
            <>
              <Title sub="Reminders stop before bedtime so sleep stays calm.">And when do you go to sleep?</Title>
              <Stepper label="Sleep time" value={p.sleepHour < 12 ? p.sleepHour + 24 : p.sleepHour} display={hourLabel(p.sleepHour)} min={19} max={26} onChange={(n) => setProfile({ sleepHour: n % 24 })} />
            </>
          )}

          {step === 7 && (
            <>
              <Title sub="This becomes your one-tap button on the Today screen.">What do you usually drink from?</Title>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {CUPS.map((ml) => (
                  <Chip key={ml} label={`${ml} ml`} hint={ml <= 150 ? 'Small cup' : ml <= 250 ? 'Glass' : ml <= 350 ? 'Mug' : ml <= 500 ? 'Bottle' : 'Big bottle'} selected={cup === ml} onPress={() => setProfile({ cupMl: ml })} />
                ))}
              </View>
            </>
          )}

          {step === 8 && (
            <View style={{ flex: 1, gap: 18 }}>
              <Title sub={`Gentle nudges between ${hourLabel(p.wakeHour)} and ${hourLabel(p.sleepHour)}, about ${reminderCountFor(goal)} a day. You can change this any time in Settings.`}>Get reminders?</Title>
              <View style={{ alignItems: 'center' }}><Pip def={PIPS[0]} size={150} /></View>
              <Button label="Yes, remind me" disabled={busy} onPress={() => chooseReminders(true)} />
              <Button label="No thanks" kind="ghost" disabled={busy} onPress={() => chooseReminders(false)} />
            </View>
          )}

          {step === 9 && (
            <View style={{ flex: 1, alignItems: 'center', gap: 16, paddingTop: 12 }}>
              <Pip def={PIPS[0]} size={140} cheer />
              <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink, textAlign: 'center' }}>{first ? `Your plan is ready, ${first}` : 'Your plan is ready'}</Text>
              <View style={{ backgroundColor: C.card, borderRadius: 28, padding: 22, alignSelf: 'stretch', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: C.sub }}>DAILY GOAL</Text>
                <Text style={{ fontSize: 48, fontWeight: '800', color: C.blue }}>{goal.toLocaleString()} ml</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.sub, textAlign: 'center' }}>
                  {`${unit === 'kg' ? `${p.weightKg} kg` : `${kgToLb(p.weightKg)} lb`} · ${ACTIVITIES.find((a) => a.id === p.activity)?.label ?? ''}${hot ? ' · hot climate' : ''}`}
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
