import { shouldCelebrateGoal } from './celebration';

describe('shouldCelebrateGoal', () => {
  const todayKey = '2026-06-15';

  it('fires when a sip crosses the daily goal', () => {
    expect(shouldCelebrateGoal({ previousMl: 1800, nextMl: 2050, goalMl: 2000, celebratedDay: null, todayKey })).toBe(true);
  });

  it('fires on the sip that lands exactly on the goal', () => {
    expect(shouldCelebrateGoal({ previousMl: 1750, nextMl: 2000, goalMl: 2000, celebratedDay: null, todayKey })).toBe(true);
  });

  it('stays quiet when the goal was already met', () => {
    expect(shouldCelebrateGoal({ previousMl: 2000, nextMl: 2250, goalMl: 2000, celebratedDay: null, todayKey })).toBe(false);
  });

  it('stays quiet while still under the goal', () => {
    expect(shouldCelebrateGoal({ previousMl: 500, nextMl: 750, goalMl: 2000, celebratedDay: null, todayKey })).toBe(false);
  });

  it('fires only once per day', () => {
    expect(shouldCelebrateGoal({ previousMl: 1500, nextMl: 2500, goalMl: 2000, celebratedDay: todayKey, todayKey })).toBe(false);
    expect(shouldCelebrateGoal({ previousMl: 1500, nextMl: 2500, goalMl: 2000, celebratedDay: '2026-06-14', todayKey })).toBe(true);
  });

  it('ignores a missing goal', () => {
    expect(shouldCelebrateGoal({ previousMl: 0, nextMl: 250, goalMl: 0, celebratedDay: null, todayKey })).toBe(false);
  });
});
