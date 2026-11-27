import React, { useState } from 'react';
import { Alert, ScrollView, Switch, View, Pressable } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pip } from '../ui/Pip';
import { Button } from '../ui/Button';
import { C } from '../ui/theme';
import { PIPS, Activity, baseGoalMl, reminderCountFor } from '../logic/hydration';
import { useStore } from '../store';
import { enableReminders } from '../reminders';
import { showPaywall } from '../purchases';

/** Read by the autopilot panel. Keep in sync with the steps below. */
export const ONBOARDING_SCREENS = 10;

const ACTIVITIES: { id: Activity; label: string }[] = [
  { id: 'low', label: 'Mostly sitting' },
  { id: 'moderate', label: 'Some movement' },
  { id: 'high', label: 'Very active' },
];

function Stepper({ label, value, unit, onChange, min, max, step = 1 }: { label: string; value: number; unit: string; onChange: (n: number) => void; min: number; max: number; step?: number }) {
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ color: C.ink, fontWeight: '800', fontSize: 17 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} onPress={() => onChange(Math.max(min, value - step))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.blue, fontSize: 24, fontWeight: '800' }}>−</Text>
        </Pressable>
        <Text style={{ minWidth: 70, textAlign: 'center', color: C.ink, fontWeight: '800', fontSize: 18 }}>{value} {unit}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} onPress={() => onChange(Math.min(max, value + step))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.blue, fontSize: 24, fontWeight: '800' }}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const hourLabel = (h: number) => `${((h + 11) % 12) + 1}${h < 12 ? ' am' : ' pm'}`;

const REASONS = ['More energy', 'Better focus', 'Clearer skin', 'Fewer headaches', 'Build a habit'];

function Dots({ step }: { step: number }) {
  return (
    <View accessibilityLabel={`Step ${step + 1} of ${ONBOARDING_SCREENS}`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 8 }}>
      {Array.from({ length: ONBOARDING_SCREENS }, (_, i) => (
        <View key={i} style={{ width: i === step ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i <= step ? C.blue : C.blueSoft }} />
      ))}
    </View>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 18, gap: 4, alignSelf: 'stretch' }}>
      <Text style={{ color: C.ink, fontWeight: '800', fontSize: 17 }}>{title}</Text>
      <Text style={{ color: C.sub, fontWeight: '600', fontSize: 15 }}>{body}</Text>
    </View>
  );
}

export function Onboarding({ onPro }: { onPro: () => void }) {
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [sipped, setSipped] = useState(false);
  const [reasons, setReasons] = useState<string[]>([]);
  const [remindersOn, setRemindersOn] = useState(false);
  const p = state.profile;
  const goal = baseGoalMl(p);
  const next = () => setStep((s) => Math.min(ONBOARDING_SCREENS - 1, s + 1));

  const chooseReminders = async (withReminders: boolean) => {
    let on = false;
    if (withReminders) {
      on = await enableReminders(p.wakeHour, p.sleepHour, goal);
      if (!on) Alert.alert('Reminders are off', 'You can turn them on any time in Settings.');
    }
    setRemindersOn(on);
    next();
  };

  const finish = async (tryPro: boolean) => {
    if (tryPro) {
      const r = await showPaywall();
      if (r === 'purchased') onPro();
    }
    update({ onboarded: true, remindersOn });
  };

  const title = (t: string) => <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink }}>{t}</Text>;
  const sub = (t: string) => <Text style={{ fontSize: 16, color: C.sub, fontWeight: '600' }}>{t}</Text>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.sky }}>
      <Dots step={step} />
      <ScrollView contentContainerStyle={{ padding: 24, gap: 18, flexGrow: 1 }}>
        {step === 0 && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingTop: 40 }}>
            <Pip def={PIPS[0]} size={190} cheer={sipped} />
            <Text style={{ fontSize: 34, fontWeight: '800', color: C.ink, textAlign: 'center' }}>Meet Pip</Text>
            <Text style={{ fontSize: 18, color: C.sub, textAlign: 'center', fontWeight: '600' }}>Every sip fills Pip&apos;s pond. Try one.</Text>
            {!sipped ? (
              <Button label="Sip 250 ml" onPress={() => { setSipped(true); }} style={{ alignSelf: 'stretch' }} />
            ) : (
              <>
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.blue }}>Nice. Pip says thanks.</Text>
                <Button label="Continue" onPress={next} style={{ alignSelf: 'stretch' }} />
              </>
            )}
          </View>
        )}
        {step === 1 && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <Pip def={PIPS[1]} size={150} cheer />
            <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink, textAlign: 'center' }}>Most of us drink too little</Text>
            <Text style={{ fontSize: 17, color: C.sub, textAlign: 'center', fontWeight: '600' }}>Even mild thirst can leave you tired and foggy. Pondly makes drinking enough feel like a game.</Text>
            <Button label="Continue" onPress={next} style={{ alignSelf: 'stretch' }} />
          </View>
        )}
        {step === 2 && (
          <>
            {title('What would you like from water?')}
            {sub('Pick any that apply.')}
            <View style={{ gap: 10 }}>
              {REASONS.map((r) => {
                const on = reasons.includes(r);
                return (
                  <Pressable key={r} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setReasons(on ? reasons.filter((x) => x !== r) : [...reasons, r])}
                    style={{ minHeight: 52, borderRadius: 24, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: on ? C.blue : C.card }}>
                    <Text style={{ fontWeight: '800', fontSize: 17, color: on ? '#fff' : C.ink }}>{r}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Button label="Continue" onPress={next} />
          </>
        )}
        {step === 3 && (
          <>
            {title('Your weight')}
            {sub('Your goal starts from your weight. It stays on this phone.')}
            <Stepper label="Weight" value={p.weightKg} unit="kg" min={30} max={200} onChange={(n) => update({ profile: { ...p, weightKg: n } })} />
            <Button label="Continue" onPress={next} />
          </>
        )}
        {step === 4 && (
          <>
            {title('How active are you?')}
            {sub('On a typical day.')}
            <View style={{ gap: 10 }}>
              {ACTIVITIES.map((a) => (
                <Pressable key={a.id} accessibilityRole="button" accessibilityState={{ selected: p.activity === a.id }} onPress={() => update({ profile: { ...p, activity: a.id } })}
                  style={{ paddingHorizontal: 18, minHeight: 52, borderRadius: 24, justifyContent: 'center', backgroundColor: p.activity === a.id ? C.blue : C.card }}>
                  <Text style={{ fontWeight: '800', fontSize: 17, color: p.activity === a.id ? '#fff' : C.ink }}>{a.label}</Text>
                </Pressable>
              ))}
            </View>
            <Button label="Continue" onPress={next} />
          </>
        )}
        {step === 5 && (
          <>
            {title('Your day')}
            {sub('Reminders only come while you are awake.')}
            <Stepper label="I wake at" value={p.wakeHour} unit="h" min={4} max={12} onChange={(n) => update({ profile: { ...p, wakeHour: n } })} />
            <Stepper label="I sleep at" value={p.sleepHour} unit="h" min={20} max={26} onChange={(n) => update({ profile: { ...p, sleepHour: n % 24 } })} />
            <Button label="Continue" onPress={next} />
          </>
        )}
        {step === 6 && (
          <View style={{ flex: 1, gap: 16, justifyContent: 'center' }}>
            {title('Hot day? Pondly knows')}
            {sub('The Thirst Forecast checks today\'s weather near you and suggests a bigger goal when it is hot.')}
            <Feature title="Thirst Forecast" body="Your goal adapts to the heat, once a day." />
            <Feature title="Private by design" body="Only an approximate location is used, and only for the weather." />
            <Button label="Continue" onPress={next} />
          </View>
        )}
        {step === 7 && (
          <View style={{ flex: 1, gap: 16, justifyContent: 'center' }}>
            {title('Collect Pips, keep streaks')}
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
              {PIPS.slice(0, 4).map((d) => <Pip key={d.id} def={d} size={70} />)}
            </View>
            <Feature title="New Pips" body="Unlock friends for Pip with streaks and litres logged." />
            <Feature title="Circles" body="Join friends with a code and keep each other going." />
            <Button label="Continue" onPress={next} />
          </View>
        )}
        {step === 8 && (
          <View style={{ flex: 1, alignItems: 'center', gap: 16, paddingTop: 12 }}>
            <Pip def={PIPS[0]} size={120} cheer />
            <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink }}>Your plan is ready</Text>
            <View style={{ backgroundColor: C.card, borderRadius: 28, padding: 22, alignSelf: 'stretch', alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: C.sub }}>DAILY GOAL</Text>
              <Text style={{ fontSize: 48, fontWeight: '800', color: C.blue }}>{goal.toLocaleString()} ml</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.sub }}>{reminderCountFor(goal)} reminders, {hourLabel(p.wakeHour)} to {hourLabel(p.sleepHour)}</Text>
            </View>
            <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: C.ink }}>Tips and updates</Text>
                <Text style={{ fontSize: 13, color: C.sub, fontWeight: '600' }}>Occasional hydration tips. Optional, off by default.</Text>
              </View>
              <Switch accessibilityLabel="Tips and updates" value={state.pushTips} onValueChange={(v) => update({ pushTips: v })} />
            </View>
            <Text style={{ fontSize: 15, color: C.sub, textAlign: 'center', fontWeight: '600' }}>Pondly can nudge you through the day. You choose; no account needed.</Text>
            <Button label="Turn on reminders" onPress={() => chooseReminders(true)} style={{ alignSelf: 'stretch' }} />
            <Button label="Not now" kind="ghost" onPress={() => chooseReminders(false)} />
          </View>
        )}
        {step === 9 && (
          <View style={{ flex: 1, gap: 16, justifyContent: 'center' }}>
            {title('Try Pondly Pro free')}
            {sub('7 days free, then pick weekly, monthly, yearly or a one-time lifetime unlock. Cancel any time.')}
            <Feature title="Thirst Forecast goals" body="Apply the weather-adjusted goal every day." />
            <Feature title="Support Pip" body="Pondly has no ads and no account." />
            <Button label="See Pro options" onPress={() => finish(true)} />
            <Button label="Maybe later" kind="ghost" onPress={() => finish(false)} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
