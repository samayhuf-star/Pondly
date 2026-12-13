import AsyncStorage from '@react-native-async-storage/async-storage';
import { nextStreakMilestone } from './entitlement';

const KEY = 'pondly.paywall.milestones.v1';

async function readShown(): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as number[];
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

async function writeShown(shown: number[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(shown));
}

/** Returns a streak milestone to celebrate with the paywall, or null. Marks it shown. */
export async function consumeStreakPaywall(streak: number): Promise<number | null> {
  const shown = await readShown();
  const next = nextStreakMilestone(streak, shown);
  if (next == null) return null;
  await writeShown([...shown, next]);
  return next;
}
