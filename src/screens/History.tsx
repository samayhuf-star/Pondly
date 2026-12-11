import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../ui/theme';
import { dayKey, totalMl } from '../logic/hydration';
import { useStore } from '../store';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CHART_H = 160;

export function History() {
  const { colors } = useTheme();
  const { state, goalToday, baseGoal, streak } = useStore();

  const week = useMemo(() => {
    const days: { key: string; label: string; ml: number; goal: number; isToday: boolean }[] = [];
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = dayKey(d);
      const goal = state.goals[key] ?? (i === 0 ? goalToday : baseGoal);
      days.push({
        key,
        label: DAY_LABELS[d.getDay()],
        ml: totalMl(state.log[key]),
        goal: Math.max(1, goal),
        isToday: i === 0,
      });
    }
    return days;
  }, [state.log, state.goals, goalToday, baseGoal]);

  const maxBar = Math.max(...week.map((d) => Math.max(d.ml, d.goal)), 1);
  const weekTotal = week.reduce((sum, d) => sum + d.ml, 0);
  const daysHit = week.filter((d) => d.ml >= d.goal).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 22, gap: 18 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.ink }}>History</Text>
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.sub }}>Your last seven days with Pip.</Text>

        <View
          accessibilityLabel={`Weekly chart. ${daysHit} of 7 days at goal. ${weekTotal.toLocaleString()} milliliters total.`}
          style={{ backgroundColor: colors.card, borderRadius: 28, padding: 18, gap: 16, borderWidth: 1, borderColor: colors.line }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: CHART_H + 28, gap: 6 }}>
            {week.map((d) => {
              const fillH = Math.max(d.ml > 0 ? 8 : 0, Math.round((d.ml / maxBar) * CHART_H));
              const goalH = Math.round((d.goal / maxBar) * CHART_H);
              const hit = d.ml >= d.goal;
              return (
                <View key={d.key} style={{ flex: 1, alignItems: 'center', height: CHART_H + 28, justifyContent: 'flex-end', gap: 6 }}>
                  <View style={{ width: '100%', height: CHART_H, justifyContent: 'flex-end', alignItems: 'center' }}>
                    <View style={{ position: 'absolute', bottom: 0, width: '72%', maxWidth: 28, height: goalH, borderRadius: 12, backgroundColor: colors.blueSoft }} />
                    <View style={{ width: '72%', maxWidth: 28, height: fillH, borderRadius: 12, backgroundColor: hit ? colors.blue : colors.water }} />
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: d.isToday ? colors.blue : colors.sub }}>{d.label}</Text>
                </View>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800', color: colors.ink }}>{`${daysHit}/7 goals hit`}</Text>
            <Text style={{ fontWeight: '700', color: colors.sub }}>{`${weekTotal.toLocaleString()} ml`}</Text>
          </View>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 18, gap: 10, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>This week</Text>
          {week.slice().reverse().map((d) => (
            <View key={`row-${d.key}`} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '800', color: d.isToday ? colors.blue : colors.ink }}>{d.isToday ? 'Today' : d.label}</Text>
              <Text style={{ fontWeight: '700', color: colors.sub }}>
                {`${d.ml.toLocaleString()} / ${d.goal.toLocaleString()} ml`}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ backgroundColor: colors.sky, borderRadius: 24, padding: 18, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.ink }}>
            {streak === 1 ? '1 day streak' : `${streak} day streak`}
          </Text>
          <Text style={{ fontWeight: '700', color: colors.sub, marginTop: 4 }}>Keep sipping so Pip stays happy in the pond.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
