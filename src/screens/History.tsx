import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Card } from '../ui/Card';
import { Icon, type IconName } from '../ui/Icon';
import { space, type, useTheme } from '../ui/theme';
import { AdNativeCard } from '../ui/AdNativeCard';
import { dayKey, totalMl } from '../logic/hydration';
import { DRINKS, drinkById } from '../logic/drinks';
import { useStore } from '../store';

type Range = 'week' | 'month';
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const CHART_H = 168;

interface Day { key: string; date: Date; ml: number; goal: number; isToday: boolean; drinks: string[] }

export function History({ pro = false, onOpenInsights }: { pro?: boolean; onOpenInsights?: () => void }) {
  const { colors } = useTheme();
  const { state, goalToday, baseGoal, streak } = useStore();
  const [range, setRange] = useState<Range>('week');
  const count = range === 'week' ? 7 : 30;

  const days = useMemo(() => {
    const out: Day[] = [];
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    for (let i = count - 1; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = dayKey(d);
      out.push({ key, date: d, ml: totalMl(state.log[key]), goal: Math.max(1, state.goals[key] ?? (i === 0 ? goalToday : baseGoal)), isToday: i === 0, drinks: DRINKS.filter((x) => (state.log[key] ?? []).some((e) => drinkById(e.drink).id === x.id)).map((x) => x.emoji) });
    }
    return out;
  }, [count, state.log, state.goals, goalToday, baseGoal]);

  const maxBar = Math.max(...days.map((d) => Math.max(d.ml, d.goal)), 1);
  const goalLine = Math.round((Math.max(...days.map((d) => d.goal)) / maxBar) * CHART_H);
  const logged = days.filter((d) => d.ml > 0);
  const average = logged.length ? Math.round(logged.reduce((s, d) => s + d.ml, 0) / logged.length / 50) * 50 : 0;
  const hit = days.filter((d) => d.ml >= d.goal).length;
  const barWidth = range === 'week' ? 26 : 6;

  const stats: { icon: IconName; tint: string; value: string; label: string }[] = [
    { icon: 'flame', tint: colors.apricot, value: `${streak}`, label: streak === 1 ? 'day streak' : 'day streak' },
    { icon: 'drop', tint: colors.waterDeep, value: `${(average / 1000).toFixed(1)} L`, label: 'daily average' },
    { icon: 'target', tint: colors.blue, value: `${hit}/${count}`, label: 'goals hit' },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingTop: space.sm, paddingBottom: space.xl, gap: space.md }} showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink }}>History</Text>

        <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.blueSoft, borderRadius: 12, padding: 3 }}>
          {(['week', 'month'] as Range[]).map((r) => {
            const selected = range === r;
            return (
              <Pressable key={r} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={r === 'week' ? 'Week' : 'Month'} onPress={() => setRange(r)}
                style={{ flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.card : 'transparent' }}>
                <Text style={{ ...type.subhead, fontWeight: '600', color: selected ? colors.ink : colors.sub }}>{r === 'week' ? 'Week' : 'Month'}</Text>
              </Pressable>
            );
          })}
        </View>

        <Card accessibilityLabel={`${range === 'week' ? 'Last 7 days' : 'Last 30 days'}. ${hit} days at goal. Average ${average} milliliters.`} style={{ gap: space.md, paddingVertical: space.lg }}>
          <View>
            <Text style={{ ...type.caption, color: colors.sub, textTransform: 'uppercase', letterSpacing: 0.6 }}>Average</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text style={{ fontSize: 34, fontWeight: '700', color: colors.ink }}>{average.toLocaleString()}</Text>
              <Text style={{ ...type.headline, color: colors.sub }}>ml / day</Text>
            </View>
          </View>
          <View style={{ height: CHART_H, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: goalLine, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.pink }} />
            {days.map((d) => {
              const h = d.ml > 0 ? Math.max(8, Math.round((d.ml / maxBar) * CHART_H)) : 4;
              const met = d.ml >= d.goal;
              return (
                <View key={d.key} style={{ width: barWidth, height: h, borderRadius: barWidth / 2, backgroundColor: d.ml === 0 ? colors.line : met ? colors.blue : colors.water }} />
              );
            })}
          </View>
          {range === 'week' && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {days.map((d) => (
                <Text key={`l-${d.key}`} style={{ width: barWidth, textAlign: 'center', ...type.caption, fontWeight: d.isToday ? '700' : '500', color: d.isToday ? colors.blue : colors.sub }}>{DAY_LABELS[d.date.getDay()]}</Text>
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Legend color={colors.blue} label="Goal met" />
            <Legend color={colors.water} label="Under goal" />
            <Legend color={colors.pink} label="Goal" line />
          </View>
        </Card>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {stats.map((s) => (
            <Card key={s.label} accessibilityLabel={`${s.value} ${s.label}`} style={{ flex: 1, gap: 6, paddingVertical: 14, paddingHorizontal: 12 }}>
              <Icon name={s.icon} size={20} color={s.tint} />
              <Text style={{ ...type.title2, fontWeight: '700', color: colors.ink }}>{s.value}</Text>
              <Text style={{ ...type.caption, color: colors.sub }}>{s.label}</Text>
            </Card>
          ))}
        </View>

        {onOpenInsights && (
          <Pressable accessibilityRole="button" accessibilityLabel="Open weekly insights" onPress={onOpenInsights}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="sparkle" size={22} color={colors.blue} />
              <View style={{ flex: 1 }}>
                <Text style={{ ...type.headline, color: colors.ink }}>Weekly insights</Text>
                <Text style={{ ...type.subhead, color: colors.sub }}>Your week at a glance, plus a tip</Text>
              </View>
              <Icon name="chevron" size={18} color={colors.sub} />
            </Card>
          </Pressable>
        )}

        {!pro ? <AdNativeCard pro={pro} /> : null}

        <Card style={{ paddingVertical: 4 }}>
          {days.slice().reverse().slice(0, 7).map((d, i) => {
            const met = d.ml >= d.goal;
            const pct = Math.min(1, d.ml / d.goal);
            return (
              <View key={`row-${d.key}`} accessible accessibilityLabel={`${d.isToday ? 'Today' : DAY_NAMES[d.date.getDay()]}, ${d.ml} of ${d.goal} milliliters`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i === 0 ? 0 : 0.5, borderTopColor: colors.line }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: met ? colors.blue : colors.blueSoft }}>
                  <Icon name={met ? 'check' : 'drop'} size={16} color={met ? colors.onPrimary : colors.blue} strokeWidth={2.4} />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ ...type.callout, fontWeight: '600', color: colors.ink }}>{`${d.isToday ? 'Today' : DAY_NAMES[d.date.getDay()]}${d.drinks.length ? '  ' + d.drinks.join(' ') : ''}`}</Text>
                    <Text style={{ ...type.subhead, color: colors.sub, fontVariant: ['tabular-nums'] }}>{`${d.ml.toLocaleString()} / ${d.goal.toLocaleString()} ml`}</Text>
                  </View>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.blueSoft, overflow: 'hidden' }}>
                    <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: met ? colors.blue : colors.water }} />
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Legend({ color, label, line }: { color: string; label: string; line?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={line ? { width: 14, borderTopWidth: 2, borderStyle: 'dashed', borderColor: color } : { width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ ...type.caption, color: colors.sub }}>{label}</Text>
    </View>
  );
}
