import AsyncStorage from '@react-native-async-storage/async-storage';
import { FORECAST_REWARD_UNLOCK_MS } from './admobConfig';
export { isForecastUnlockActive } from './adsLogic';

const FORECAST_UNLOCK_KEY = 'pondly.ads.forecastUnlockUntil';

export async function readForecastUnlockUntil(): Promise<number | null> {
  try {
    const raw = await AsyncStorage.getItem(FORECAST_UNLOCK_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export async function grantForecastUnlock(nowMs = Date.now(), durationMs = FORECAST_REWARD_UNLOCK_MS): Promise<number> {
  const until = nowMs + durationMs;
  try {
    await AsyncStorage.setItem(FORECAST_UNLOCK_KEY, String(until));
  } catch {
    // still return until for in-memory use
  }
  return until;
}

export async function clearForecastUnlock(): Promise<void> {
  try {
    await AsyncStorage.removeItem(FORECAST_UNLOCK_KEY);
  } catch {
    // ignore
  }
}
