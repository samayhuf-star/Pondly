import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Card } from '../ui/Card';
import { Icon, type IconName } from '../ui/Icon';
import { space, type, useTheme } from '../ui/theme';
import { useStore } from '../store';
import { track } from '../analytics';
import { weeklyInsights } from '../logic/insights';

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const CHART_H = 160;

/** Weekly insights. Free for everyone. */
export function Insights({ onClose }: { onClose: () => void }) {
  const { colors } = useTheme();
  const { state, baseGoal, streak, todayKey } = useStore();
  const data = useMemo(
    () => weeklyInsights(state.log, state.goals, baseGoal, new Date(`${todayKey}T12:00:00`), streak),
    [state.log, state.goals, baseGoal, todayKey, streak],
  );

  useEffect(() => {
    void track('weekly_insights_viewed', { goal_hit_days: data.goalHitDays, streak: data.streak });
    // Fire once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxBar = Math.max(...data.days.map((d) => Math.max(d.ml, d.goal)), 1);
  const goalLine = Math.round((Math.max(...data.days.map((d) => d.goal)) / maxBar) * CHART_H);
  const bestLabel = data.best ? `${data.best.isToday ? 'Today' : DAY_NAMES[data.best.date.getDay()]}` : 'None yet';

  const stats: { icon: IconName; tint: string; value: string; label: string }[] = [
    { icon: 'drop', tint: colors.waterDeep, value: `${data.averageMl.toLocaleString()} ml`, label: 'daily average' },
    { icon: 'target', tint: colors.blue, value: `${data.goalHitDays}/7`, label: 'goal-hit days' },
    { icon: 'sparkle', tint: colors.apricot, value: bestLabel, label: data.best ? `best day, ${data.best.ml.toLocaleString()} ml` : 'best day' },
    { icon: 'flame', tint: colors.apricot, value: `${data.streak}`, label: 'day streak' },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingTop: space.md, paddingBottom: space.xl, gap: space.md }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink }}>Weekly insights</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={18} color={colors.blue} />
          </Pressable>
        </View>

        <Card accessibilityLabel={`Last 7 days. ${data.goalHitDays} days at goal. Average ${data.averageMl} milliliters.`} style={{ gap: space.md, paddingVertical: space.lg }}>
          <Text style={{ ...type.caption, color: colors.sub, textTransform: 'uppercase', letterSpacing: 0.6 }}>Last 7 days</Text>
          <View style={{ height: CHART_H, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: goalLine, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.pink }} />
            {data.days.map((d) => {
              const h = d.ml > 0 ? Math.max(8, Math.round((d.ml / maxBar) * CHART_H)) : 4;
              return <View key={d.key} style={{ width: 28, height: h, borderRadius: 14, backgroundColor: d.ml === 0 ? colors.line : d.ml >= d.goal ? colors.blue : colors.water }} />;
            })}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {data.days.map((d) => (
              <Text key={`l-${d.key}`} style={{ width: 28, textAlign: 'center', ...type.caption, fontWeight: d.isToday ? '700' : '500', color: d.isToday ? colors.blue : colors.sub }}>{DAY_LABELS[d.date.getDay()]}</Text>
            ))}
          </View>
        </Card>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {stats.map((s) => (
            <Card key={s.label} accessibilityLabel={`${s.value} ${s.label}`} style={{ flexBasis: '47%', flexGrow: 1, gap: 6, paddingVertical: 14, paddingHorizontal: 12 }}>
              <Icon name={s.icon} size={20} color={s.tint} />
              <Text style={{ ...type.title2, fontWeight: '700', color: colors.ink }}>{s.value}</Text>
              <Text style={{ ...type.caption, color: colors.sub }}>{s.label}</Text>
            </Card>
          ))}
        </View>

        <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Text style={{ fontSize: 28 }}>💧</Text>
          <Text style={{ ...type.body, color: colors.ink, flex: 1 }}>{data.tip}</Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}
