import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../ui/Text';
import { Capy } from '../ui/Capy';
import { Button } from '../ui/Button';
import { C } from '../ui/theme';
import { Activity, SKINS, baseGoalMl, reminderCountFor } from '../logic/hydration';
import { State, useStore } from '../store';
import { enableReminders } from '../reminders';
import { showPaywall } from '../purchases';

const Bear = ({ size, cheer }: { size: number; cheer?: boolean }) => <Capy def={SKINS[0]} size={size} cheer={cheer} live />;

const RED = '#C8102E';
const BG = ['#D9ECFF', '#FFE3EC', '#E1F5E0', '#FFF0C9', '#E9E1FF', '#D7F3F2', '#FFE6D3', '#DFF0FF', '#F9E0F4', '#E6F6D4', '#D9ECFF', '#FFE9C7', '#E9E1FF', '#D9ECFF', '#E1F5E0'];
const TILES = ['#2B6FD6', '#E0568A', '#3FA45B', '#E8A21A', '#7D5BD6', '#1FA5A0', '#E5733F'];

type Opt = [string, string];
type Step =
  | { k: 'welcome' }
  | { k: 'name' }
  | { k: 'you' }
  | { k: 'choice'; key: 'personality' | 'mainGoal' | 'activityLabel' | 'remindStyle' | 'shares'; bubble: string; title: string; sub: string; err: string; opts: Opt[] }
  | { k: 'multi'; key: 'otherGoals'; bubble: string; title: string; sub: string; opts: Opt[] }
  | { k: 'chips'; key: 'drinks'; bubble: string; title: string; sub: string; opts: string[] }
  | { k: 'stepper'; key: 'glassesNow' | 'weightKg' | 'wakeHour' | 'sleepHour'; bubble: string; title: string; sub: string; unit: string; min: number; max: number; quick: number[]; time?: boolean }
  | { k: 'proof' }
  | { k: 'summary' };

const STEPS: Step[] = [
  { k: 'welcome' },
  { k: 'name' },
  { k: 'you' },
  { k: 'choice', key: 'personality', bubble: 'How should I talk to you?', title: 'Pick my personality', sub: 'You can change this any time.', err: 'Choose a personality to continue.', opts: [['Cheerleader', 'Loud, proud, high fives'], ['Gentle and kind', 'Soft nudges, no pressure'], ['Straight talker', 'Short and honest'], ['Mindful guide', 'Calm and steady']] },
  { k: 'choice', key: 'mainGoal', bubble: 'What brings you here?', title: 'What is your main goal?', sub: 'Pick the one that matters most.', err: 'Choose a goal to continue.', opts: [['Drink more water', 'Build the habit'], ['More energy', 'Beat the afternoon slump'], ['Better skin', 'Glow from the inside'], ['Healthier weight', 'Swap sugary drinks']] },
  { k: 'multi', key: 'otherGoals', bubble: 'Anything else on your list?', title: 'Other goals', sub: 'Pick as many as you like.', opts: [['Sleep better', 'Wind down well'], ['Focus at work', 'Clear head'], ['Fewer headaches', 'Stay hydrated'], ['Workout recovery', 'Refuel properly']] },
  { k: 'proof' },
  { k: 'stepper', key: 'glassesNow', bubble: 'How much do you drink now?', title: 'Glasses per day', sub: 'A rough guess is perfect.', unit: 'glasses', min: 0, max: 16, quick: [2, 4, 6, 8] },
  { k: 'stepper', key: 'weightKg', bubble: 'This sets your daily goal.', title: 'Your weight', sub: 'Used only to size your goal.', unit: 'kg', min: 30, max: 200, quick: [55, 65, 75, 85] },
  { k: 'stepper', key: 'wakeHour', bubble: 'When does your day start?', title: 'You wake up at', sub: 'I will not ping you before this.', unit: 'wake time', min: 4, max: 12, time: true, quick: [6, 7, 8, 9] },
  { k: 'stepper', key: 'sleepHour', bubble: 'And when do you wind down?', title: 'You go to bed at', sub: 'No reminders after this.', unit: 'bed time', min: 20, max: 26, time: true, quick: [21, 22, 23, 24] },
  { k: 'choice', key: 'activityLabel', bubble: 'How active are you?', title: 'Your activity level', sub: 'More movement means more water.', err: 'Choose your activity level.', opts: [['Mostly sitting', 'Desk or couch'], ['Lightly active', 'Walks and chores'], ['Active', 'Workouts most days'], ['Very active', 'Sport or heavy work']] },
  { k: 'chips', key: 'drinks', bubble: 'What do you usually sip?', title: 'Your favourite drinks', sub: 'Pick a few.', opts: ['Water', 'Tea', 'Coffee', 'Juice', 'Soda', 'Milk', 'Smoothie', 'Sparkling'] },
  { k: 'choice', key: 'remindStyle', bubble: 'How often should I nudge you?', title: 'Reminder style', sub: 'Pick what fits your day.', err: 'Choose a reminder style.', opts: [['Every hour', 'Steady and regular'], ['Every 2 hours', 'Light touch'], ['Around meals', 'Breakfast, lunch, dinner'], ['Only when I ask', 'No automatic pings']] },
  { k: 'choice', key: 'shares', bubble: 'Who is in your pond?', title: 'Who shares your pond?', sub: 'Friends keep each other going.', err: 'Choose who joins your pond.', opts: [['Family', 'Everyone in one pond'], ['Friends', 'Cheer each other on'], ['My partner', 'Two bears, one pond'], ['Just me', 'Quiet and private']] },
  { k: 'summary' },
];

const ACTIVITY_MAP: Record<string, Activity> = { 'Mostly sitting': 'low', 'Lightly active': 'low', Active: 'moderate', 'Very active': 'high' };
const hourLabel = (h: number) => { const x = ((h % 24) + 24) % 24; return `${x % 12 === 0 ? 12 : x % 12}:00 ${x >= 12 ? 'PM' : 'AM'}`; };

export function Onboarding() {
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [activityLabel, setActivityLabel] = useState('');
  const p = state.profile;
  const st = STEPS[step];
  const nm = state.petName.trim() || 'Your bear';
  const ans = (k: string) => state.answers[k] ?? '';
  const list = (k: string) => (ans(k) ? ans(k).split('|') : []);
  const glassesNow = Number(ans('glassesNow') || 4);
  const goal = baseGoalMl(p);
  const glasses = Math.max(1, Math.round(goal / 250));

  const selected = (key: string): string => {
    if (key === 'activityLabel') return activityLabel;
    return ans(key);
  };
  const valid = (): boolean => {
    if (st.k === 'name') return !!state.petName.trim();
    if (st.k === 'you') return !!state.displayName.trim();
    if (st.k === 'choice') return !!selected(st.key);
    return true;
  };
  const setField = (patch: Partial<State>) => { setTried(false); update(patch); };
  const toggle = (key: 'otherGoals' | 'drinks', v: string) => {
    const a = list(key);
    const i = a.indexOf(v);
    if (i >= 0) a.splice(i, 1); else a.push(v);
    setField({ answers: { ...state.answers, [key]: a.join('|') } });
  };
  const stepperValue = (key: 'glassesNow' | 'weightKg' | 'wakeHour' | 'sleepHour') => (key === 'glassesNow' ? glassesNow : key === 'weightKg' ? p.weightKg : key === 'wakeHour' ? p.wakeHour : p.sleepHour);
  const setStepper = (key: 'glassesNow' | 'weightKg' | 'wakeHour' | 'sleepHour', v: number) => {
    if (key === 'glassesNow') setField({ answers: { ...state.answers, glassesNow: String(v) } });
    else setField({ profile: { ...p, [key]: key === 'sleepHour' ? v % 24 : v } });
  };

  const finish = async () => {
    const wantsReminders = ans('remindStyle') !== 'Only when I ask';
    let on = false;
    if (wantsReminders) {
      on = await enableReminders(p.wakeHour, p.sleepHour, goal);
      if (!on) Alert.alert('Reminders are off', 'You can turn them on any time in Settings.');
    }
    // Paywall comes right after the questions; it stays optional while plans are set up.
    await showPaywall();
    update({ onboarded: true, remindersOn: on });
  };

  const next = () => {
    if (!valid()) { setTried(true); return; }
    if (st.k === 'choice' && st.key === 'activityLabel') update({ profile: { ...p, activity: ACTIVITY_MAP[activityLabel] ?? 'moderate' } });
    if (step >= STEPS.length - 1) { finish(); return; }
    setTried(false);
    setStep(step + 1);
  };
  const cta = st.k === 'welcome' ? "Let's go" : st.k === 'summary' ? 'Start my pond' : 'Continue';
  const showErr = tried && !valid();

  const Card = ({ o, i, on, onPress }: { o: Opt; i: number; on: boolean; onPress: () => void }) => (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 12, minHeight: 64, backgroundColor: on ? '#fff' : 'rgba(255,255,255,0.8)', borderWidth: 3, borderColor: on ? '#2B6FD6' : 'transparent' }}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: TILES[i % TILES.length], alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 17 }}>{o[0].charAt(0)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{o[0]}</Text>
        <Text style={{ fontSize: 13, color: C.sub }}>{o[1]}</Text>
      </View>
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 3, borderColor: on ? '#2B6FD6' : '#B9C5DE', backgroundColor: on ? '#2B6FD6' : '#fff' }} />
    </Pressable>
  );
  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={{ minHeight: 46, paddingHorizontal: 20, borderRadius: 23, justifyContent: 'center', backgroundColor: on ? '#2B6FD6' : 'rgba(255,255,255,0.85)' }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: on ? '#fff' : C.ink }}>{label}</Text>
    </Pressable>
  );
  const Question = ({ bubble, title, sub }: { bubble: string; title: string; sub: string }) => (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Bear size={76} />
        <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 22, borderBottomLeftRadius: 6, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{bubble}</Text>
        </View>
      </View>
      <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink }}>{title}</Text>
      <Text style={{ fontSize: 15, color: C.sub, fontWeight: '600' }}>{sub}</Text>
    </>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG[step] }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingTop: 8, height: 52 }}>
          {step > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => { setTried(false); setStep(step - 1); }}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink }}>‹</Text>
            </Pressable>
          )}
          <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.65)' }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: '#2B6FD6', width: `${Math.round(((step + 1) / STEPS.length) * 100)}%` }} />
          </View>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, gap: 12, flexGrow: 1 }}>
          {st.k === 'welcome' && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingTop: 20 }}>
              <Bear size={230} />
              <Text style={{ fontSize: 38, fontWeight: '800', color: C.ink, textAlign: 'center' }}>Hi, I&apos;m your new water buddy</Text>
              <Text style={{ fontSize: 18, color: C.sub, textAlign: 'center', fontWeight: '600' }}>Answer a few quick questions and I&apos;ll shape your daily pond around you.</Text>
            </View>
          )}
          {st.k === 'name' && (
            <>
              <Question bubble="First things first. What should I be called?" title="Name your bear" sub="Pick something you will smile at every morning." />
              <Text style={{ fontSize: 14, fontWeight: '800', color: C.ink }}>Bear&apos;s name</Text>
              <TextInput accessibilityLabel="Bear's name" value={state.petName} onChangeText={(t) => setField({ petName: t })} placeholder="Type a name" maxLength={16}
                style={{ height: 58, borderRadius: 18, borderWidth: 3, borderColor: showErr ? RED : 'transparent', paddingHorizontal: 18, fontSize: 22, fontWeight: '700', backgroundColor: '#fff', color: C.ink }} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {['Biscuit', 'Bubbles', 'Mochi', 'Coco'].map((n) => (
                  <Pressable key={n} accessibilityRole="button" onPress={() => setField({ petName: n })} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.75)' }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: C.ink }}>{n}</Text>
                  </Pressable>
                ))}
              </View>
              {showErr && <Text accessibilityRole="alert" style={{ color: RED, fontSize: 14, fontWeight: '800' }}>Give your bear a name to continue.</Text>}
            </>
          )}
          {st.k === 'you' && (
            <>
              <Question bubble="Nice to meet you! And you are?" title="What should we call you?" sub="Friends in your shared pond will see this name." />
              <Text style={{ fontSize: 14, fontWeight: '800', color: C.ink }}>Your name</Text>
              <TextInput accessibilityLabel="Your name" value={state.displayName} onChangeText={(t) => setField({ displayName: t.slice(0, 20) })} placeholder="Type your name" maxLength={20}
                style={{ height: 58, borderRadius: 18, borderWidth: 3, borderColor: showErr ? RED : 'transparent', paddingHorizontal: 18, fontSize: 22, fontWeight: '700', backgroundColor: '#fff', color: C.ink }} />
              {showErr && <Text accessibilityRole="alert" style={{ color: RED, fontSize: 14, fontWeight: '800' }}>Enter your name to continue.</Text>}
            </>
          )}
          {st.k === 'choice' && (
            <>
              <Question bubble={st.bubble} title={st.title} sub={st.sub} />
              {st.opts.map((o, i) => (
                <Card key={o[0]} o={o} i={i} on={selected(st.key) === o[0]} onPress={() => {
                  setTried(false);
                  if (st.key === 'activityLabel') setActivityLabel(o[0]); else update({ answers: { ...state.answers, [st.key]: o[0] } });
                }} />
              ))}
              {showErr && <Text accessibilityRole="alert" style={{ color: RED, fontSize: 14, fontWeight: '800' }}>{st.err}</Text>}
            </>
          )}
          {st.k === 'multi' && (
            <>
              <Question bubble={st.bubble} title={st.title} sub={st.sub} />
              {st.opts.map((o, i) => <Card key={o[0]} o={o} i={i} on={list('otherGoals').includes(o[0])} onPress={() => toggle('otherGoals', o[0])} />)}
            </>
          )}
          {st.k === 'chips' && (
            <>
              <Question bubble={st.bubble} title={st.title} sub={st.sub} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {st.opts.map((o) => <Chip key={o} label={o} on={list('drinks').includes(o)} onPress={() => toggle('drinks', o)} />)}
              </View>
            </>
          )}
          {st.k === 'stepper' && (() => {
            const cur = stepperValue(st.key);
            const fmt = (v: number) => (st.time ? hourLabel(v) : String(v));
            return (
              <>
                <Question bubble={st.bubble} title={st.title} sub={st.sub} />
                <View style={{ alignItems: 'center', gap: 18, paddingTop: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Less" onPress={() => setStepper(st.key, Math.max(st.min, cur - 1))} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 34, fontWeight: '800', color: '#2B6FD6' }}>−</Text>
                    </Pressable>
                    <View style={{ minWidth: 150, alignItems: 'center', backgroundColor: '#fff', borderRadius: 28, paddingVertical: 16, paddingHorizontal: 12 }}>
                      <Text style={{ fontSize: st.time ? 34 : 56, fontWeight: '800', color: '#2B6FD6' }}>{fmt(cur)}</Text>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: C.sub }}>{st.unit}</Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel="More" onPress={() => setStepper(st.key, Math.min(st.max, cur + 1))} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#2B6FD6', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 34, fontWeight: '800', color: '#fff' }}>+</Text>
                    </Pressable>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                    {st.quick.map((q) => <Chip key={q} label={fmt(q)} on={cur === q || (st.key === 'sleepHour' && cur % 24 === q % 24)} onPress={() => setStepper(st.key, q)} />)}
                  </View>
                </View>
              </>
            );
          })()}
          {st.k === 'proof' && (
            <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
              <Text style={{ fontSize: 32, fontWeight: '800', color: C.ink }}>Small sips add up with a buddy</Text>
              <View style={{ backgroundColor: '#fff', borderRadius: 26, padding: 22, alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 22, height: 150 }}>
                  <View style={{ alignItems: 'center', gap: 6 }}><View style={{ width: 74, height: 60, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: '#C9D6EE' }} /><Text style={{ fontSize: 13, fontWeight: '800', color: C.ink }}>On your own</Text></View>
                  <View style={{ alignItems: 'center', gap: 6 }}><View style={{ width: 74, height: 120, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: '#2B6FD6' }} /><Text style={{ fontSize: 13, fontWeight: '800', color: C.ink }}>With Pondly</Text></View>
                </View>
                <Text style={{ marginTop: 12, fontSize: 18, fontWeight: '800', color: C.sub }}>Your bear cheers every sip</Text>
              </View>
              <Text style={{ fontSize: 16, color: C.sub, fontWeight: '600' }}>{nm} will cheer you on every day.</Text>
            </View>
          )}
          {st.k === 'summary' && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <Bear size={170} cheer />
              <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink, textAlign: 'center' }}>{nm} made your plan</Text>
              <View style={{ backgroundColor: '#fff', borderRadius: 26, paddingVertical: 16, paddingHorizontal: 34, alignItems: 'center' }}>
                <Text style={{ fontSize: 56, fontWeight: '800', color: '#2B6FD6' }}>{glasses}</Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.sub }}>glasses a day ({goal.toLocaleString()} ml)</Text>
              </View>
              <Text style={{ fontSize: 15, color: C.sub, textAlign: 'center', fontWeight: '600' }}>
                {ans('personality') || 'Friendly'} style, {(ans('shares') || 'just you').toLowerCase()} in the pond.{'\n'}
                {ans('remindStyle') || 'Every hour'}, {hourLabel(p.wakeHour)} to {hourLabel(p.sleepHour)} ({reminderCountFor(goal)} reminders)
              </Text>
            </View>
          )}
        </ScrollView>
        <View style={{ paddingHorizontal: 22, paddingBottom: 12 }}>
          <Button label={cta} onPress={next} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
