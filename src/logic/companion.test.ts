import {
  activityFromWork,
  climateIsHot,
  companionById,
  isEarlyBird,
  isNightOwl,
  pickCompanion,
  pickCompanionId,
  scoreCompanions,
  sleepHours,
  CompanionQuiz,
} from './companion';

const base: CompanionQuiz = {
  nature: 'focused',
  work: 'on_feet',
  wakeHour: 7,
  sleepHour: 23,
  waterNow: 'enough',
  alcohol: 'sometimes',
  caffeine: 'some',
  exercise: 'weekly',
  climate: 'mild',
};

describe('sleep helpers', () => {
  test('sleepHours wraps midnight', () => {
    expect(sleepHours(7, 23)).toBe(8);
    expect(sleepHours(8, 0)).toBe(8);
    expect(sleepHours(9, 1)).toBe(8);
    expect(sleepHours(7, 7)).toBe(24);
  });
  test('night owl vs early bird', () => {
    expect(isNightOwl(10, 1)).toBe(true);
    expect(isNightOwl(7, 23)).toBe(false);
    expect(isEarlyBird(6, 22)).toBe(true);
    expect(isEarlyBird(8, 23)).toBe(false);
  });
});

describe('pickCompanion', () => {
  test('balanced mild answers prefer Pip', () => {
    expect(pickCompanionId(base)).toBe('pip');
    expect(pickCompanion(base).name).toBe('Pip');
  });

  test('hot climate, low water and outdoor work pick Cami the camel', () => {
    const id = pickCompanionId({
      ...base,
      nature: 'busy',
      work: 'outdoor',
      waterNow: 'low',
      climate: 'hot',
      alcohol: 'often',
      exercise: 'weekly',
    });
    expect(id).toBe('cami');
  });

  test('playful high-water types pick Otto the otter', () => {
    expect(pickCompanionId({
      ...base,
      nature: 'playful',
      work: 'on_feet',
      waterNow: 'lots',
      caffeine: 'none',
      exercise: 'weekly',
      climate: 'mild',
    })).toBe('otto');
  });

  test('focused desk + caffeine picks Cleo the cat', () => {
    expect(pickCompanionId({
      ...base,
      nature: 'focused',
      work: 'desk',
      wakeHour: 7,
      sleepHour: 23,
      waterNow: 'some',
      caffeine: 'lots',
      exercise: 'rare',
      climate: 'mild',
    })).toBe('cleo');
  });

  test('late sleeper with lots of caffeine picks Owlivia', () => {
    expect(pickCompanionId({
      ...base,
      nature: 'busy',
      work: 'desk',
      wakeHour: 10,
      sleepHour: 2,
      waterNow: 'some',
      caffeine: 'lots',
      exercise: 'rare',
      climate: 'cool',
    })).toBe('owlivia');
  });

  test('social daily trainers pick Delph the dolphin', () => {
    expect(pickCompanionId({
      ...base,
      nature: 'social',
      work: 'physical',
      waterNow: 'lots',
      exercise: 'daily',
      climate: 'mild',
      caffeine: 'some',
    })).toBe('delph');
  });

  test('calm long sleepers pick Koko the koala', () => {
    expect(pickCompanionId({
      ...base,
      nature: 'calm',
      work: 'desk',
      wakeHour: 8,
      sleepHour: 22,
      waterNow: 'low',
      alcohol: 'never',
      caffeine: 'none',
      exercise: 'rare',
      climate: 'cool',
    })).toBe('koko');
  });

  test('outdoor playful types pick Flip the frog', () => {
    expect(pickCompanionId({
      ...base,
      nature: 'playful',
      work: 'outdoor',
      waterNow: 'lots',
      alcohol: 'sometimes',
      caffeine: 'none',
      exercise: 'daily',
      climate: 'hot',
      wakeHour: 7,
      sleepHour: 22,
    })).toBe('flip');
  });

  test('unknown id falls back to Pip', () => {
    expect(companionById('nope').id).toBe('pip');
    expect(companionById(undefined).name).toBe('Pip');
  });

  test('work type maps onto existing activity bonuses', () => {
    expect(activityFromWork('desk')).toBe('low');
    expect(activityFromWork('on_feet')).toBe('moderate');
    expect(activityFromWork('outdoor')).toBe('high');
    expect(activityFromWork('physical')).toBe('high');
    expect(climateIsHot('hot')).toBe(true);
    expect(climateIsHot('mild')).toBe(false);
  });

  test('every companion can win some quiz', () => {
    const winners = new Set([
      pickCompanionId(base),
      pickCompanionId({ ...base, nature: 'busy', work: 'outdoor', waterNow: 'low', climate: 'hot', alcohol: 'often' }),
      pickCompanionId({ ...base, nature: 'playful', waterNow: 'lots', caffeine: 'none' }),
      pickCompanionId({ ...base, nature: 'focused', work: 'desk', waterNow: 'some', caffeine: 'lots', exercise: 'rare' }),
      pickCompanionId({ ...base, nature: 'busy', work: 'desk', wakeHour: 10, sleepHour: 2, caffeine: 'lots', exercise: 'rare', climate: 'cool' }),
      pickCompanionId({ ...base, nature: 'social', work: 'physical', waterNow: 'lots', exercise: 'daily' }),
      pickCompanionId({ ...base, nature: 'calm', work: 'desk', wakeHour: 8, sleepHour: 22, waterNow: 'low', alcohol: 'never', caffeine: 'none', exercise: 'rare', climate: 'cool' }),
      pickCompanionId({ ...base, nature: 'playful', work: 'outdoor', waterNow: 'lots', caffeine: 'none', exercise: 'daily', climate: 'hot', sleepHour: 22 }),
    ]);
    expect(winners.size).toBeGreaterThanOrEqual(8);
  });

  test('scores are numbers for all eight animals', () => {
    const s = scoreCompanions(base);
    expect(Object.keys(s).sort()).toEqual(['cami', 'cleo', 'delph', 'flip', 'koko', 'otto', 'owlivia', 'pip'].sort());
  });
});
