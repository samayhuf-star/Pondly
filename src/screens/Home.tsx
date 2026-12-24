import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Share, TextInput, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip, DAY_MOOD_LINE, pipDayMood } from '../ui/Pip';
import { PondHero } from '../ui/PondHero';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { Celebration } from '../ui/Celebration';
import { cardShadow, fonts, space, type, useTheme } from '../ui/theme';
import { SKINS, totalMl } from '../logic/hydration';
import { DRINKS, DEFAULT_DRINK, drinkById, effectiveMl, type DrinkId } from '../logic/drinks';
import { track } from '../analytics';
import { shouldCelebrateGoal } from '../logic/celebration';
import { maybeShowGoalInterstitial } from '../ads';
import { gearById } from '../logic/gear';
import { useStore } from '../store';

const AMOUNTS = [150, 250, 350, 500];

function greeting(d: Date): string {
  const h = d.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function sipClock(t: number): string {
  const d = new Date(t);
  const h = d.getHours();
  const hour = h % 12 === 0 ? 12 : h % 12;
  const minute = `${d.getMinutes()}`.padStart(2, '0');
  return `${hour}:${minute} ${h >= 12 ? 'PM' : 'AM'}`;
}

function Chip({ amount, onPress }: { amount: number; onPress: () => void }) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[{ flex: 1 }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${amount} milliliters`}
        onPressIn={() => {
          // Shared values are mutable by design (Reanimated).
          // eslint-disable-next-line react-hooks/immutability
          scale.value = withSpring(0.9, { damping: 14, stiffness: 320 });
        }}
        onPressOut={() => {
          // eslint-disable-next-line react-hooks/immutability
          scale.value = withSpring(1, { damping: 10, stiffness: 220 });
        }}
        onPress={onPress}
        style={[{ height: 68, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 2 }, cardShadow(colors)]}
      >
        <Icon name="drop" size={18} color={colors.waterDeep} />
        <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.ink }}>{`+${amount}`}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Home() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const { state, todayKey, goalToday, baseGoal, streak, chestReady, claimChest, addWater, undoLast } = useStore();
  const [prize, setPrize] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [drink, setDrink] = useState<DrinkId>(DEFAULT_DRINK);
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

  const dismissCelebration = useCallback(() => {
    setCelebrating(false);
    // Natural break after goal celebration — frequency / first-session gated.
    void maybeShowGoalInterstitial();
  }, []);
  const progress = goalToday > 0 ? ml / goalToday : 0;
  const percent = Math.min(100, Math.round(progress * 100));
  const done = ml >= goalToday && goalToday > 0;
  const skin = SKINS.find((s) => s.id === state.activePip) ?? SKINS[0];
  const mood = pipDayMood(ml, goalToday, entries.length);
  const recent = [...entries].reverse().slice(0, 4);
  const left = Math.max(0, goalToday - ml);
  const heroWidth = width - space.screen * 2;
  const heroHeight = Math.round(Math.max(300, Math.min(420, height * 0.42)));

  const sip = (amount: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    addWater(amount, drink);
  };

  const pickDrink = (id: DrinkId) => {
    Haptics.selectionAsync().catch(() => {});
    setDrink(id);
    void track('drink_type_selected', { drink: id });
  };

  const submitCustom = () => {
    const n = Math.round(Number(customText.replace(/[^0-9.]/g, '')));
    if (!Number.isFinite(n) || n < 1 || n > 5000) {
      Alert.alert('Try again', 'Enter an amount between 1 and 5,000 ml.');
      return;
    }
    sip(n);
    setCustomText('');
    setCustomOpen(false);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingTop: space.sm, paddingBottom: space.xl, gap: space.md }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={{ ...type.caption, color: colors.sub, textTransform: 'uppercase', letterSpacing: 0.8 }}>
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
            <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink }}>{greeting(now)}</Text>
          </View>
          <View accessibilityLabel={`${streak} day streak`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 12, height: 36 }, cardShadow(colors)]}>
            <Icon name="flame" size={18} color={colors.apricot} />
            <Text style={{ ...type.headline, color: colors.ink }}>{streak}</Text>
          </View>
        </View>

        <PondHero progress={progress} width={heroWidth} height={heroHeight} badge={`${percent}%`}>
          <Pip skinId={skin.id} size={Math.round(heroHeight * 0.72)} mood={mood} step={entries.length + Math.min(4, Math.floor(progress * 5))} live sipKey={entries.length} />
        </PondHero>

        <View accessible accessibilityLabel={`${ml.toLocaleString()} of ${goalToday.toLocaleString()} milliliters, ${percent} percent. ${DAY_MOOD_LINE[mood]}.`} style={{ alignItems: 'center', gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text style={{ fontSize: 44, fontFamily: fonts.extra, color: colors.ink, fontVariant: ['tabular-nums'] }}>{ml.toLocaleString()}</Text>
            <Text style={{ ...type.title2, color: colors.sub }}>{`/ ${goalToday.toLocaleString()} ml`}</Text>
          </View>
          <Text style={{ ...type.subhead, color: colors.sub }}>
            {done ? DAY_MOOD_LINE.thrilled : `${DAY_MOOD_LINE[mood]} · ${left.toLocaleString()} ml to go`}
          </Text>
          {goalToday !== baseGoal && <Text style={{ ...type.caption, color: colors.sub }}>{`Adjusted from ${baseGoal.toLocaleString()} ml for today`}</Text>}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo last drink"
          accessibilityState={{ disabled: entries.length === 0 }}
          disabled={entries.length === 0}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            undoLast();
          }}
          style={({ pressed }) => [
            {
              height: 56,
              borderRadius: 20,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: entries.length === 0 ? colors.card : colors.blueSoft,
              borderWidth: 1.5,
              borderColor: entries.length === 0 ? colors.line : colors.blue,
              opacity: entries.length === 0 ? 0.55 : pressed ? 0.8 : 1,
            },
            entries.length === 0 ? null : cardShadow(colors),
          ]}
        >
          <Icon name="undo" size={22} color={entries.length === 0 ? colors.sub : colors.blue} />
          <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: entries.length === 0 ? colors.sub : colors.blue }}>
            {entries.length === 0 ? 'Undo' : 'Undo last drink'}
          </Text>
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" contentContainerStyle={{ gap: space.sm }}>
          {DRINKS.map((d) => {
            const selected = d.id === drink;
            return (
              <Pressable
                key={d.id}
                accessibilityRole="radio"
                accessibilityLabel={`${d.label}, counts ${Math.round(d.factor * 100)} percent`}
                accessibilityState={{ selected }}
                onPress={() => pickDrink(d.id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: selected ? colors.blueSoft : colors.card, borderWidth: 1.5, borderColor: selected ? colors.blue : colors.line }}
              >
                <Text style={{ fontSize: 16 }}>{d.emoji}</Text>
                <Text style={{ ...type.subhead, fontWeight: '600', color: selected ? colors.blue : colors.ink }}>{d.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {AMOUNTS.map((amount) => (
            <Chip key={amount} amount={amount} onPress={() => sip(amount)} />
          ))}
        </View>
        <Button label="Custom amount" kind="soft" size="md" icon="plus" onPress={() => { setCustomText(''); setCustomOpen(true); }} />

        <Card style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ ...type.headline, color: colors.ink }}>Recent drinks</Text>
            {entries.length > 0 && (
              <Pressable accessibilityRole="button" accessibilityLabel="Undo last drink" onPress={undoLast} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="undo" size={16} color={colors.blue} />
                <Text style={{ ...type.subhead, color: colors.blue }}>Undo</Text>
              </Pressable>
            )}
          </View>
          {recent.length === 0 && <Text style={{ ...type.callout, color: colors.sub }}>Nothing logged yet. A glass of water is a great start.</Text>}
          {recent.map((entry, index) => (
            <View key={`${entry.t}-${index}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.line }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 18 }}>{drinkById(entry.drink).emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ ...type.body, color: colors.ink }}>{`${drinkById(entry.drink).label} · ${entry.ml.toLocaleString()} ml`}</Text>
                {drinkById(entry.drink).factor < 1 && <Text style={{ ...type.caption, color: colors.sub }}>{`counts ${effectiveMl(entry.ml, entry.drink).toLocaleString()} ml`}</Text>}
              </View>
              <Text style={{ ...type.subhead, color: colors.sub }}>{sipClock(entry.t)}</Text>
            </View>
          ))}
        </Card>

        {(chestReady || prize) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={chestReady ? 'Open your daily chest' : 'Chest opened'}
            disabled={!chestReady}
            onPress={() => {
              const reward = claimChest();
              if (reward) setPrize(reward.gearId ? `${gearById(reward.gearId)?.name ?? 'New gear'} and ${reward.xp} XP` : `${reward.xp} bonus XP`);
            }}
          >
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.pinkSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="gift" size={22} color={colors.danger} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ ...type.headline, color: colors.ink }}>{chestReady ? 'Daily chest ready' : 'Chest opened'}</Text>
                <Text style={{ ...type.subhead, color: colors.sub }}>{prize ? `You got ${prize}` : 'Tap to open your reward'}</Text>
              </View>
            </Card>
          </Pressable>
        )}

        {done && (
          <Button
            label="Share my goal"
            kind="soft"
            size="md"
            onPress={() => Share.share({ message: `I hit my ${goalToday.toLocaleString()} ml water goal today with Pip in Pondly. ${streak}-day streak.` })}
          />
        )}
      </ScrollView>

      <Modal visible={customOpen} transparent animationType="fade" onRequestClose={() => setCustomOpen(false)}>
        <Pressable accessibilityLabel="Close custom amount" onPress={() => setCustomOpen(false)} style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', padding: space.lg }}>
          <Pressable onPress={() => {}}>
            <Card style={{ gap: space.md, padding: space.lg }}>
              <Text style={{ ...type.title2, color: colors.ink }}>Custom amount</Text>
              <Text style={{ ...type.subhead, color: colors.sub }}>{`${drinkById(drink).emoji} ${drinkById(drink).label}`}</Text>
              <TextInput
                accessibilityLabel="Custom milliliters"
                keyboardType="number-pad"
                autoFocus
                value={customText}
                onChangeText={setCustomText}
                onSubmitEditing={submitCustom}
                placeholder="200"
                placeholderTextColor={colors.sub}
                style={{ height: 56, borderRadius: 16, backgroundColor: colors.bg, paddingHorizontal: 16, color: colors.ink, fontSize: 22, fontFamily: fonts.bold }}
              />
              <Text style={{ ...type.caption, color: colors.sub }}>Milliliters, between 1 and 5,000.</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm }}>
                <Button label="Cancel" kind="ghost" size="md" onPress={() => setCustomOpen(false)} />
                <Button label="Add" size="md" onPress={submitCustom} />
              </View>
            </Card>
          </Pressable>
        </Pressable>
      </Modal>
      <Celebration visible={celebrating} onDone={dismissCelebration} />
    </Screen>
  );
}
