import { effectiveMl } from './drinks';
import { Log, dayKey } from './hydration';

/** Friendly copy only. These are hydration reminders, not health or AI claims. */
export const GENTLE_REMINDER_LINES = [
  'Pip the axolotl is ready for a sip.',
  'A small glass keeps the pond full.',
  'Quick sip break. Your pond is waiting.',
  'Water check: how about 250 ml?',
];

export const PATTERN_NUDGE_BODY = 'Afternoon sip? The pond is a little quiet.';

export interface PatternNudge {
  hour: number;
  minute: number;
  body: string;
}

/** True when the minute is strictly after wake and strictly before sleep, including nights that pass midnight. */
export function isInsideWakeHours(hour: number, minute: number, wakeHour: number, sleepHour: number): boolean {
  const start = (((wakeHour % 24) + 24) % 24) * 60;
  let end = (((sleepHour % 24) + 24) % 24) * 60;
  let cursor = (((hour % 24) + 24) % 24) * 60 + Math.min(59, Math.max(0, minute));
  if (end <= start) end += 1440;
  if (cursor < start) cursor += 1440;
  return cursor > start && cursor < end;
}

function hourOverlapsWake(hour: number, wakeHour: number, sleepHour: number): boolean {
  return isInsideWakeHours(hour, 0, wakeHour, sleepHour) || isInsideWakeHours(hour, 30, wakeHour, sleepHour);
}

function recentDayKeys(today: Date, count: number): string[] {
  const keys: string[] = [];
  for (let i = 1; i <= count; i++) {
    keys.push(dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)));
  }
  return keys;
}

/**
 * Looks at recent logged days for an afternoon hour that is quieter than the rest of the
 * waking day, then suggests one gentle nudge inside the wake/sleep window.
 * Days with no logs are ignored. No pattern means no extra nudge.
 */
export function patternNudges(input: {
  log: Log;
  wakeHour: number;
  sleepHour: number;
  today?: Date;
  lookbackDays?: number;
}): PatternNudge[] {
  const today = input.today ?? new Date();
  const lookback = input.lookbackDays ?? 7;
  const days = recentDayKeys(today, lookback).filter((key) => (input.log[key]?.length ?? 0) > 0);
  if (days.length === 0) return [];

  const afternoonHours: number[] = [];
  for (let hour = 12; hour <= 17; hour++) {
    if (hourOverlapsWake(hour, input.wakeHour, input.sleepHour)) afternoonHours.push(hour);
  }
  if (afternoonHours.length === 0) return [];

  const sumByHour = new Map<number, number>();
  for (const key of days) {
    for (const entry of input.log[key] ?? []) {
      const hour = new Date(entry.t).getHours();
      sumByHour.set(hour, (sumByHour.get(hour) ?? 0) + effectiveMl(entry.ml, entry.drink));
    }
  }
  const avg = (hour: number) => (sumByHour.get(hour) ?? 0) / days.length;

  const awakeHours: number[] = [];
  for (let hour = 0; hour < 24; hour++) {
    if (hourOverlapsWake(hour, input.wakeHour, input.sleepHour)) awakeHours.push(hour);
  }
  const awakeAvg = awakeHours.length === 0 ? 0 : awakeHours.reduce((sum, hour) => sum + avg(hour), 0) / awakeHours.length;

  let bestHour = afternoonHours[0];
  let bestAvg = avg(bestHour);
  for (const hour of afternoonHours.slice(1)) {
    const value = avg(hour);
    const lower = value < bestAvg - 1e-6;
    const tieCloser = Math.abs(value - bestAvg) <= 1e-6 && Math.abs(hour - 15) < Math.abs(bestHour - 15);
    if (lower || tieCloser) {
      bestHour = hour;
      bestAvg = value;
    }
  }
  if (bestAvg + 1e-6 >= awakeAvg) return [];

  const minute = isInsideWakeHours(bestHour, 30, input.wakeHour, input.sleepHour) ? 30 : 0;
  if (!isInsideWakeHours(bestHour, minute, input.wakeHour, input.sleepHour)) return [];

  return [{ hour: bestHour, minute, body: PATTERN_NUDGE_BODY }];
}
