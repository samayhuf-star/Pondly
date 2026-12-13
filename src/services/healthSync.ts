import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Water-intake sync for Apple Health (HealthKit) and Android Health Connect.
 *
 * Target native packages, intentionally not installed in this Expo build:
 * - iOS: `@kingstinct/react-native-healthkit`
 * - Android: `react-native-health-connect`
 *
 * Do NOT dynamically require those packages here. Metro treats a missing module as a fatal
 * JS exception even inside try/catch, which aborted the app on every quick-add in build 16.
 * Until a package is linked, only an explicitly registered adapter (tests / future builds)
 * can sync. Settings keeps the Health UI hidden for App Review 2.1.
 */

export const HEALTH_PACKAGES = {
  ios: '@kingstinct/react-native-healthkit',
  android: 'react-native-health-connect',
} as const;

export type HealthPlatform = 'healthkit' | 'health-connect' | 'unavailable';

export interface HealthSyncStatus {
  available: boolean;
  platform: HealthPlatform;
  canRead: boolean;
  canWrite: boolean;
  label: 'Connect Health' | 'Coming soon';
  reason?: string;
}

export interface WaterSample {
  ml: number;
  start: Date;
  end: Date;
}

export interface HealthWaterAdapter {
  isAvailable(): Promise<boolean>;
  requestPermissions(): Promise<boolean>;
  readWaterMl(from: Date, to: Date): Promise<number>;
  writeWaterMl(sample: WaterSample): Promise<void>;
}

const COMING_SOON = 'Health sync is not linked in this build yet.';

function unavailable(reason: string): HealthSyncStatus {
  return {
    available: false,
    platform: 'unavailable',
    canRead: false,
    canWrite: false,
    label: 'Coming soon',
    reason,
  };
}

function targetPlatform(): Exclude<HealthPlatform, 'unavailable'> | 'unavailable' {
  if (Platform.OS === 'ios') return 'healthkit';
  if (Platform.OS === 'android') return 'health-connect';
  return 'unavailable';
}

function connected(platform: HealthPlatform): HealthSyncStatus {
  return {
    available: true,
    platform,
    canRead: true,
    canWrite: true,
    label: 'Connect Health',
  };
}

let registered: HealthWaterAdapter | null = null;

/** Test hook and escape hatch for a dev build that links HealthKit or Health Connect itself. */
export function registerHealthAdapter(adapter: HealthWaterAdapter | null): void {
  registered = adapter;
}

async function resolveAdapter(): Promise<HealthWaterAdapter | null> {
  return registered;
}

export async function getHealthSyncStatus(): Promise<HealthSyncStatus> {
  try {
    const adapter = await resolveAdapter();
    if (!adapter) return unavailable(COMING_SOON);
    const ready = await adapter.isAvailable();
    if (!ready) return unavailable('Health services are unavailable on this device.');
    const platform = targetPlatform();
    return connected(platform === 'unavailable' ? 'healthkit' : platform);
  } catch {
    return unavailable('Health sync is not available right now.');
  }
}

export async function requestHealthPermissions(): Promise<HealthSyncStatus> {
  try {
    const adapter = await resolveAdapter();
    if (!adapter) return unavailable(COMING_SOON);
    const granted = await adapter.requestPermissions();
    if (!granted) return unavailable('Health permission was not granted.');
    const platform = targetPlatform();
    return connected(platform === 'unavailable' ? 'healthkit' : platform);
  } catch {
    return unavailable('Health sync is not available right now.');
  }
}

/** Millilitres in the range, or null when sync is not available. */
export async function readWaterMl(from: Date, to: Date): Promise<number | null> {
  try {
    const adapter = await resolveAdapter();
    if (!adapter) return null;
    return await adapter.readWaterMl(from, to);
  } catch {
    return null;
  }
}

/** Writes one water sample. Returns false when the native module is missing or the write fails. */
export async function writeWaterMl(sample: WaterSample): Promise<boolean> {
  try {
    if (!(sample.ml > 0)) return false;
    const adapter = await resolveAdapter();
    if (!adapter) return false;
    await adapter.writeWaterMl(sample);
    return true;
  } catch {
    return false;
  }
}

export function healthConnectLabel(status: HealthSyncStatus): 'Connect Health' | 'Coming soon' {
  return status.available ? 'Connect Health' : 'Coming soon';
}

/** Settings hook. "Coming soon" until HealthKit or Health Connect is actually linked. */
export function useHealthSync(): {
  status: HealthSyncStatus;
  connect: () => Promise<HealthSyncStatus>;
} {
  const [status, setStatus] = useState<HealthSyncStatus>(() => unavailable(COMING_SOON));
  useEffect(() => {
    let live = true;
    getHealthSyncStatus().then((next) => {
      if (live) setStatus(next);
    });
    return () => {
      live = false;
    };
  }, []);
  const connect = useCallback(async () => {
    const next = await requestHealthPermissions();
    setStatus(next);
    return next;
  }, []);
  return { status, connect };
}
