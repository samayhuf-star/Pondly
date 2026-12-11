import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pip } from '../ui/Pip';
import { Pond } from '../ui/Pond';
import { Button } from '../ui/Button';
import { Celebration } from '../ui/Celebration';
import { useTheme } from '../ui/theme';
import { SKINS, totalMl } from '../logic/hydration';
import { moodFor, type Mood } from '../logic/vitality';
import { shouldCelebrateGoal } from '../logic/celebration';
import { gearById } from '../logic/gear';
import { useStore } from '../store';

const AMOUNTS = [150, 250, 350, 500];

function moodLabel(mood: Mood, done: boolean): { title: string; a11y: string } {
  if (done || mood === 'thrilled') return { title: 'Pip is happy — pond is full', a11y: 'Pip is happy' };
  if (mood === 'sleeping') return { title: 'Pip is sleepy', a11y: 'Pip is sleepy' };
  if (mood === 'parched' || mood === 'thirsty') return { title: 'Pip is thirsty', a11y: 'Pip is thirsty' };
  return { title: 'Pip is happy', a11y: 'Pip is happy' };
}

function sipClock(t: number): string {
  const d = new Date(t);
  const h = d.getHours();
  const hour = h % 12 === 0 ? 12 : h % 12;
  const minute = `${d.getMinutes()}`.padStart(2, '0');
  return `${hour}:${minute} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function Home() {
  const { colors } = useTheme();
  const { state, todayKey, goalToday, baseGoal, streak, chestReady, claimChest, addWater, undoLast } = useStore();
  const [prize, setPrize] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [now, setNow] = useState(() => new Date());
  const celebratedDay = useRef<string | null>(null);
  const entries = state.log[todayKey] ?? [];
  const ml = totalMl(entries);
  const prevMl = useRef(ml);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const previous = prevMl.current;
    if (shouldCelebrateGoal({ previousMl: previous, nextMl: ml, goalMl: goalToday, celebratedDay: celebratedDay.current, todayKey })) {
      celebratedDay.current = todayKey;
      setCelebrating(true);
    }
    prevMl.current = ml;
  }, [ml, goalToday, todayKey]);

  const dismissCelebration = useCallback(() => setCelebrating(false), []);
  const progress = goalToday > 0 ? ml / goalToday : 0;
  const done = ml >= goalToday && goalToday > 0;
  const pip = SKINS.find((skin) => skin.id === state.activePip) ?? SKINS[0];
  const mood = moodFor({
    ml,
    goalMl: goalToday,
    now,
    wakeHour: state.profile.wakeHour,
    sleepHour: state.profile.sleepHour,
    lastSipT: entries.length ? entries[entries.length - 1].t : undefined,
  });
  const moodCopy = moodLabel(mood, done);
  const recent = [...entries].reverse().slice(0, 6);
  const streakLabel = streak === 1 ? '1 day streak' : `${streak} day streak`;

  const submitCustom = () => {
    const n = Math.round(Number(customText.replace(/[^0-9.]/g, '')));
    if (!Number.isFinite(n) || n < 1 || n > 5000) {
      Alert.alert('Try again', 'Enter an amount between 1 and 5,000 ml.');
      return;
    }
    addWater(n);
    setCustomText('');
    setCustomOpen(false);
  };

  const openCustom = () => {
    setCustomText('');
    setCustomOpen(true);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 36, gap: 22, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 28, fontWeight: '800', color: colors.ink }}>Today</Text>
          <View accessibilityLabel={streakLabel} style={{ backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: colors.line }}>
            <Text style={{ fontWeight: '800', fontSize: 14, color: colors.ink }}>{streakLabel}</Text>
          </View>
        </View>

        <View style={{ alignSelf: 'stretch', backgroundColor: colors.sky, borderRadius: 32, paddingVertical: 20, paddingHorizontal: 16, alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.line }}>
          <Pond progress={progress} size={280}>
            <Pip body={pip.body} belly={pip.belly} gill={pip.gill} size={210} live sipKey={entries.length} />
          </Pond>
          <Text accessibilityLabel={moodCopy.a11y} style={{ fontSize: 16, fontWeight: '800', color: mood === 'sleeping' ? colors.sub : colors.mint }}>
            {moodCopy.title}
          </Text>
          <View accessibilityLabel={`${ml.toLocaleString()} of ${goalToday.toLocaleString()} milliliters`} style={{ alignItems: 'center', gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Text style={{ fontSize: 52, fontWeight: '800', color: colors.ink, lineHeight: 58 }}>{ml.toLocaleString()}</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.sub, marginBottom: 8 }}>{`/ ${goalToday.toLocaleString()} ml`}</Text>
            </View>
            {goalToday !== baseGoal && (
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.sub }}>{`Adjusted from ${baseGoal.toLocaleString()} ml`}</Text>
            )}
          </View>
        </View>

        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>Quick add</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {AMOUNTS.map((amount) => (
              <Button
                key={amount}
                label={`+${amount}`}
                kind="soft"
                onPress={() => addWater(amount)}
                style={{ flexGrow: 1, flexBasis: '40%', paddingHorizontal: 6, minHeight: 56 }}
              />
            ))}
            <Button label="Custom" kind="primary" onPress={openCustom} style={{ flexGrow: 1, flexBasis: '100%' }} />
          </View>
        </View>

        {customOpen && (
          <View style={{ alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 24, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.line }}>
            <Text style={{ fontWeight: '800', fontSize: 17, color: colors.ink }}>Custom amount (ml)</Text>
            <TextInput
              accessibilityLabel="Custom milliliters"
              keyboardType="number-pad"
              value={customText}
              onChangeText={setCustomText}
              placeholder="e.g. 200"
              placeholderTextColor={colors.sub}
              style={{ minHeight: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, color: colors.ink, fontWeight: '700', fontSize: 18 }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Cancel" kind="ghost" onPress={() => setCustomOpen(false)} style={{ flex: 1 }} />
              <Button label="Add" onPress={submitCustom} style={{ flex: 1 }} />
            </View>
          </View>
        )}

        <View style={{ alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 24, padding: 18, gap: 12, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>Recent sips</Text>
          {recent.length === 0 && <Text style={{ fontSize: 15, fontWeight: '700', color: colors.sub }}>Nothing logged yet. A glass is a good start.</Text>}
          {recent.map((entry, index) => (
            <View key={`${entry.t}-${index}`} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>{`${entry.ml.toLocaleString()} ml`}</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.sub }}>{sipClock(entry.t)}</Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          {entries.length > 0 && <Button label="Undo last" kind="ghost" onPress={undoLast} />}
          {done && (
            <Button
              label="Share my goal"
              kind="primary"
              onPress={() => Share.share({ message: `I hit my ${goalToday.toLocaleString()} ml water goal today with Pip in Pondly. ${streak}-day streak.` })}
            />
          )}
        </View>

        {(chestReady || prize) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={chestReady ? 'Open your daily chest' : 'Chest opened'}
            disabled={!chestReady}
            onPress={() => {
              const reward = claimChest();
              if (reward) setPrize(reward.gearId ? `${gearById(reward.gearId)?.name ?? 'New gear'} and ${reward.xp} XP` : `${reward.xp} bonus XP`);
            }}
            style={{ alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 24, padding: 16, alignItems: 'center', gap: 4, borderWidth: 2, borderColor: chestReady ? colors.water : colors.line }}
          >
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>{chestReady ? 'Daily chest ready' : 'Chest opened'}</Text>
            {prize && <Text style={{ fontSize: 15, fontWeight: '700', color: colors.sub }}>{`You got ${prize}`}</Text>}
          </Pressable>
        )}
      </ScrollView>
      <Celebration visible={celebrating} onDone={dismissCelebration} />
    </SafeAreaView>
  );
}
