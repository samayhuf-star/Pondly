/**
 * Personality-to-companion scoring for Pondly.
 * Onboarding answers pick one of eight pond animals. Pip the penguin stays the
 * app mascot and the default when scores are tied or missing.
 */

export type Nature = 'calm' | 'busy' | 'playful' | 'focused' | 'social';
export type WorkType = 'desk' | 'on_feet' | 'outdoor' | 'physical';
export type WaterNow = 'low' | 'some' | 'enough' | 'lots';
export type Alcohol = 'never' | 'sometimes' | 'often';
export type Caffeine = 'none' | 'some' | 'lots';
export type Exercise = 'rare' | 'weekly' | 'daily';
export type Climate = 'cool' | 'mild' | 'hot';

export interface CompanionQuiz {
  nature: Nature;
  work: WorkType;
  wakeHour: number; // 0-23
  sleepHour: number; // 0-23
  waterNow: WaterNow;
  alcohol: Alcohol;
  caffeine: Caffeine;
  exercise: Exercise;
  climate: Climate;
}

export type Species = 'penguin' | 'camel' | 'otter' | 'cat' | 'owl' | 'dolphin' | 'koala' | 'frog';

export interface Companion {
  id: string;
  name: string;
  species: Species;
  title: string;
  blurb: string;
  body: string;
  belly: string;
  accent: string; // scarf, bow, or equivalent accent, same role as Pip's pink scarf
}

/** Hours between sleep and wake, wrapping midnight. */
export function sleepHours(wakeHour: number, sleepHour: number): number {
  return (wakeHour - sleepHour + 24) % 24 || 24;
}

/** Bedtime is midnight or later (0-4), a classic night-owl window. */
export function isNightOwl(wakeHour: number, sleepHour: number): boolean {
  return sleepHour <= 4 || wakeHour >= 9;
}

export function isEarlyBird(wakeHour: number, sleepHour: number): boolean {
  return wakeHour <= 6 && sleepHour >= 21;
}

export const COMPANIONS: Companion[] = [
  {
    id: 'pip',
    name: 'Pip',
    species: 'penguin',
    title: 'the steady penguin',
    blurb: 'Balanced, loyal and always up for a sip. Pip keeps the pond calm and the routine easy.',
    body: '#2F4A6D',
    belly: '#FFFFFF',
    accent: '#FF8FA3',
  },
  {
    id: 'cami',
    name: 'Cami',
    species: 'camel',
    title: 'the desert camel',
    blurb: 'Tough in the heat and great at stretching every drop. Cami reminds you to top up before you run dry.',
    body: '#C4843A',
    belly: '#FFE8C4',
    accent: '#FF8FA3',
  },
  {
    id: 'otto',
    name: 'Otto',
    species: 'otter',
    title: 'the playful otter',
    blurb: 'Curious, splashy and always in the water. Otto turns every glass into a little game.',
    body: '#3E6B7A',
    belly: '#F3E6D0',
    accent: '#FF8FA3',
  },
  {
    id: 'cleo',
    name: 'Cleo',
    species: 'cat',
    title: 'the focused cat',
    blurb: 'Independent and precise. Cleo likes a quiet desk and a cup nearby, on your terms.',
    body: '#5A4A63',
    belly: '#FFF6E8',
    accent: '#FF8FA3',
  },
  {
    id: 'owlivia',
    name: 'Owlivia',
    species: 'owl',
    title: 'the night owl',
    blurb: 'Sharp after dark and gentle in the morning. Owlivia watches your late hours and still counts every sip.',
    body: '#3A3A5C',
    belly: '#F4E8C8',
    accent: '#FF8FA3',
  },
  {
    id: 'delph',
    name: 'Delph',
    species: 'dolphin',
    title: 'the social dolphin',
    blurb: 'Energetic, social and always moving. Delph loves a full pond and a workout with friends.',
    body: '#2F6F9F',
    belly: '#E8F6FF',
    accent: '#FF8FA3',
  },
  {
    id: 'koko',
    name: 'Koko',
    species: 'koala',
    title: 'the calm koala',
    blurb: 'Soft, sleepy and unhurried. Koko keeps hydration gentle so rest stays just as important.',
    body: '#7A6B62',
    belly: '#F7F0E8',
    accent: '#FF8FA3',
  },
  {
    id: 'flip',
    name: 'Flip',
    species: 'frog',
    title: 'the outdoor frog',
    blurb: 'Happiest in fresh air and changing weather. Flip jumps in whenever the day gets active.',
    body: '#3F8F5B',
    belly: '#E8FFE8',
    accent: '#FF8FA3',
  },
];

export const COMPANION_IDS = COMPANIONS.map((c) => c.id);
const BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c])) as Record<string, Companion>;

export function companionById(id: string | undefined | null): Companion {
  return (id && BY_ID[id]) || BY_ID.pip;
}

export type CompanionScores = Record<string, number>;

/**
 * Score each animal from the quiz. Higher is a better fit.
 * Weights are small integers so ties are rare and easy to test.
 */
export function scoreCompanions(q: CompanionQuiz): CompanionScores {
  const s: CompanionScores = Object.fromEntries(COMPANION_IDS.map((id) => [id, 0]));

  // Personality / nature
  if (q.nature === 'calm') { s.koko += 4; s.pip += 2; s.cleo += 1; }
  if (q.nature === 'busy') { s.cleo += 3; s.owlivia += 2; s.pip += 1; s.cami += 1; }
  if (q.nature === 'playful') { s.otto += 4; s.flip += 2; s.delph += 2; }
  if (q.nature === 'focused') { s.cleo += 4; s.owlivia += 2; s.pip += 1; }
  if (q.nature === 'social') { s.delph += 4; s.otto += 2; s.pip += 1; }

  // Work type
  if (q.work === 'desk') { s.cleo += 3; s.owlivia += 2; s.pip += 1; }
  if (q.work === 'on_feet') { s.pip += 2; s.otto += 2; s.delph += 1; }
  if (q.work === 'outdoor') { s.flip += 4; s.cami += 3; s.otto += 1; }
  if (q.work === 'physical') { s.delph += 3; s.cami += 2; s.flip += 2; }

  // Sleep
  if (isNightOwl(q.wakeHour, q.sleepHour)) { s.owlivia += 5; s.cleo += 1; }
  if (isEarlyBird(q.wakeHour, q.sleepHour)) { s.pip += 2; s.delph += 1; s.koko -= 1; }
  const rest = sleepHours(q.wakeHour, q.sleepHour);
  if (rest >= 9) s.koko += 3;
  if (rest <= 6) { s.owlivia += 2; s.cami += 1; }

  // Current water intake
  if (q.waterNow === 'low') { s.cami += 4; s.koko += 1; s.cleo += 1; }
  if (q.waterNow === 'some') { s.pip += 2; s.cleo += 1; }
  if (q.waterNow === 'enough') { s.pip += 3; s.otto += 1; }
  if (q.waterNow === 'lots') { s.otto += 4; s.delph += 3; s.flip += 1; }

  // Alcohol (often = extra hydration support, not a judgement)
  if (q.alcohol === 'often') { s.cami += 3; s.flip += 1; }
  if (q.alcohol === 'sometimes') { s.pip += 1; s.flip += 1; }
  if (q.alcohol === 'never') { s.koko += 1; s.pip += 1; }

  // Caffeine
  if (q.caffeine === 'lots') { s.owlivia += 3; s.cleo += 2; s.cami += 1; }
  if (q.caffeine === 'some') { s.pip += 1; s.cleo += 1; }
  if (q.caffeine === 'none') { s.koko += 2; s.otto += 1; }

  // Exercise
  if (q.exercise === 'daily') { s.delph += 4; s.flip += 2; s.otto += 1; }
  if (q.exercise === 'weekly') { s.pip += 2; s.otto += 1; s.flip += 1; }
  if (q.exercise === 'rare') { s.koko += 3; s.cleo += 1; }

  // Climate
  if (q.climate === 'hot') { s.cami += 5; s.flip += 2; }
  if (q.climate === 'mild') { s.pip += 2; s.otto += 1; s.flip += 1; }
  if (q.climate === 'cool') { s.pip += 3; s.koko += 1; s.owlivia += 1; }

  return s;
}

/**
 * Pick the highest-scoring companion. Ties go to Pip when Pip is tied for
 * first; otherwise the first of the tied ids in COMPANIONS order.
 */
export function pickCompanionId(q: CompanionQuiz): string {
  const s = scoreCompanions(q);
  const max = Math.max(...COMPANION_IDS.map((id) => s[id]));
  const tied = COMPANION_IDS.filter((id) => s[id] === max);
  if (tied.includes('pip')) return 'pip';
  return tied[0];
}

export function pickCompanion(q: CompanionQuiz): Companion {
  return companionById(pickCompanionId(q));
}

/** Map work type onto the existing activity bonus used for the daily goal. */
export function activityFromWork(work: WorkType): 'low' | 'moderate' | 'high' {
  if (work === 'desk') return 'low';
  if (work === 'physical' || work === 'outdoor') return 'high';
  return 'moderate';
}

export function climateIsHot(climate: Climate): boolean {
  return climate === 'hot';
}
