import { dayKey, type Log } from './hydration';
import { GENTLE_REMINDER_LINES, PATTERN_NUDGE_BODY, isInsideWakeHours, patternNudges } from './patternReminders';

const today = new Date(2026, 5, 15, 12, 0, 0);
const banned = /diagnos|medical advice|doctor|dehydr|artificial intelligence|\bAI\b|treatment|symptom/i;

function logAt(offsetDays: number, hours: { hour: number; ml: number }[]): Log {
  const log: Log = {};
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offsetDays);
  const key = dayKey(day);
  log[key] = hours.map(({ hour, ml }) => {
    const at = new Date(day);
    at.setHours(hour, 0, 0, 0);
    return { t: at.getTime(), ml };
  });
  return log;
}

function merge(parts: Log[]): Log {
  return Object.assign({}, ...parts);
}

describe('pattern reminders', () => {
  it('keeps every nudge inside wake and sleep hours', () => {
    const log = merge([1, 2, 3, 4, 5].map((offset) => logAt(offset, [{ hour: 8, ml: 600 }])));
    const windows: [number, number][] = [[7, 23], [6, 14], [14, 22], [20, 2], [5, 9], [11, 18]];
    for (const [wake, sleep] of windows) {
      for (const nudge of patternNudges({ log, wakeHour: wake, sleepHour: sleep, today })) {
        expect(isInsideWakeHours(nudge.hour, nudge.minute, wake, sleep)).toBe(true);
        expect(nudge.hour).toBeGreaterThanOrEqual(12);
        expect(nudge.hour).toBeLessThanOrEqual(17);
      }
    }
  });

  it('nudges a quiet afternoon and skips hours outside the waking day', () => {
    const log = merge([1, 2, 3].map((offset) => logAt(offset, [{ hour: 8, ml: 500 }, { hour: 19, ml: 500 }])));
    const nudge = patternNudges({ log, wakeHour: 7, sleepHour: 23, today });
    expect(nudge).toEqual([{ hour: 15, minute: 30, body: PATTERN_NUDGE_BODY }]);
    expect(patternNudges({ log, wakeHour: 18, sleepHour: 23, today })).toEqual([]);
    expect(patternNudges({ log, wakeHour: 20, sleepHour: 2, today })).toEqual([]);
  });

  it('does not add a nudge when the afternoon matches the rest of the day', () => {
    const even = Array.from({ length: 16 }, (_, index) => ({ hour: 7 + index, ml: 200 }));
    const log = merge([1, 2].map((offset) => logAt(offset, even)));
    expect(patternNudges({ log, wakeHour: 7, sleepHour: 23, today })).toEqual([]);
  });

  it('returns nothing when there is no recent log', () => {
    expect(patternNudges({ log: {}, wakeHour: 7, sleepHour: 23, today })).toEqual([]);
  });

  it('frames copy as a friendly sip reminder', () => {
    for (const line of [...GENTLE_REMINDER_LINES, PATTERN_NUDGE_BODY]) {
      expect(line).not.toMatch(banned);
    }
  });
});
