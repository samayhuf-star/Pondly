import { Platform } from 'react-native';

/** Web-only `?shot=` query for App Store capture scripts. Always null on native. */
export function screenshotShot(): string | null {
  if (Platform.OS !== 'web') return null;
  try {
    const w = globalThis as { location?: { search?: string } };
    return new URLSearchParams(w.location?.search ?? '').get('shot');
  } catch {
    return null;
  }
}
