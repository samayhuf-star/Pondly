import { Log, dayKey, totalMl } from './hydration';

export interface InsightDay {
  key: string;
  date: Date;
  ml: number;
  goal: number;
  isToday: boolean;
}

export interface WeeklyInsights {
  days: InsightDay[];
  /** Average over the 7 days (days with no log count as zero). */
  averageMl: number;
  goalHitDays: number;
  best: InsightDay | null;
  streak: number;
  tip: string;
}

export function lastDays(log: Log, goals: Record<string, number>, baseGoal: number, today: Date, count = 7): InsightDay[] {
  const out: InsightDay[] = [];
  const t = new Date(today);
  t.setHours(12, 0, 0, 0);
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(t);
    d.setDate(t.getDate() - i);
    const key = dayKey(d);
    out.push({ key, date: d, ml: totalMl(log[key]), goal: Math.max(1, goals[key] ?? baseGoal), isToday: i === 0 });
  }
  return out;
}

export function insightTip(days: InsightDay[], streak: number): string {
  const logged = days.filter((d) => d.ml > 0);
  if (logged.length === 0) return 'Log your first drink today and Pip will start tracking your week.';
  const hit = days.filter((d) => d.ml >= d.goal).length;
  if (hit >= 6) return 'Amazing week! Your pond is thriving. Keep the rhythm going.';
  if (streak >= 3) return `${streak} days in a row. Keep it going with a glass soon after you wake up.`;
  const past = days.filter((d) => !d.isToday);
  const avgPct = past.reduce((s, d) => s + Math.min(1, d.ml / d.goal), 0) / Math.max(1, past.length);
  if (logged.length <= 3) return 'Try logging a little every day. Even small sips add up.';
  if (avgPct < 0.6) return 'You are getting about half way on most days. Try a glass with each meal.';
  if (avgPct < 1) return 'So close! One extra glass in the afternoon could tip more days over your goal.';
  return 'Nice consistency. Keep a bottle nearby to stay on track.';
}

export function weeklyInsights(log: Log, goals: Record<string, number>, baseGoal: number, today: Date, streak: number): WeeklyInsights {
  const days = lastDays(log, goals, baseGoal, today, 7);
  const total = days.reduce((s, d) => s + d.ml, 0);
  const withWater = days.filter((d) => d.ml > 0);
  const best = withWater.length ? withWater.reduce((a, b) => (b.ml > a.ml ? b : a)) : null;
  return {
    days,
    averageMl: Math.round(total / days.length),
    goalHitDays: days.filter((d) => d.ml >= d.goal).length,
    best,
    streak,
    tip: insightTip(days, streak),
  };
}
