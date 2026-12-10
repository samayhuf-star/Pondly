import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pip } from '../ui/Pip';
import { Pond } from '../ui/Pond';
import { Button } from '../ui/Button';
import { Celebration } from '../ui/Celebration';
import { useTheme } from '../ui/theme';
import { SKINS, totalMl } from '../logic/hydration';
import { moodFor } from '../logic/vitality';
import { shouldCelebrateGoal } from '../logic/celebration';
import { gearById } from '../logic/gear';
import { useStore } from '../store';

const AMOUNTS = [150, 250, 350, 500];

function sipClock(t: number): string {
  const d = new Date(t);
  const h = d.getHours();
  const hour = h % 12 === 0 ? 12 : h % 12;
  const minute = `${d.getMinutes()}`.padStart(2, '0');
  return `${hour}:${minute} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function Home({ onSettings }: { onSettings: () => void }) {
  const { colors } = useTheme();
  const { state, todayKey, goalToday, baseGoal, streak, chestReady, claimChest, addWater, undoLast } = useStore();
  const [prize, setPrize] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);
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
  const recent = [...entries].reverse().slice(0, 6);
  const streakLabel = streak === 1 ? '1 day streak' : `${streak} day streak`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 36, gap: 28, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
          <View accessibilityLabel={streakLabel} style={{ backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: colors.ink }}>{streakLabel}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={onSettings} style={{ minWidth: 44, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontWeight: '800', color: colors.blue }}>Settings</Text>
          </Pressable>
        </View>

        <Pond progress={progress} size={300}>
          <Pip body={pip.body} belly={pip.belly} gill={pip.gill} size={230} live sipKey={entries.length} />
        </Pond>

        <View accessibilityLabel={`${ml.toLocaleString()} of ${goalToday.toLocaleString()} milliliters`} style={{ alignItems: 'center', gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Text style={{ fontSize: 64, fontWeight: '800', color: colors.ink, lineHeight: 70 }}>{ml.toLocaleString()}</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.sub, marginBottom: 10 }}>{`/ ${goalToday.toLocaleString()} ml`}</Text>
          </View>
          {goalToday !== baseGoal && (
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.sub }}>{`Adjusted from ${baseGoal.toLocaleString()} ml for today`}</Text>
          )}
          <Text style={{ fontSize: 15, fontWeight: '700', color: mood === 'sleeping' ? colors.sub : colors.mint }}>
            {done ? 'Pond is full' : mood === 'sleeping' ? 'Pip is resting' : 'Pip is floating along'}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignSelf: 'stretch' }}>
          {AMOUNTS.map((amount) => (
            <Button key={amount} label={`+${amount} ml`} kind="soft" onPress={() => addWater(amount)} style={{ flexGrow: 1, flexBasis: '40%', paddingHorizontal: 6 }} />
          ))}
        </View>

        <View style={{ alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 24, padding: 18, gap: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>Today</Text>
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
              onPress={() => Share.share({ message: `I hit my ${goalToday.toLocaleString()} ml water goal today with Pondly. ${streak}-day streak.` })}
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
            style={{ alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 24, padding: 16, alignItems: 'center', gap: 4, borderWidth: 3, borderColor: chestReady ? colors.water : colors.line }}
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
