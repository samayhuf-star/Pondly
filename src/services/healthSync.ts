import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Water-intake sync for Apple Health (HealthKit) and Android Health Connect.
 *
 * Target native packages, intentionally not installed in this Expo build:
 * - iOS: `@kingstinct/react-native-healthkit`
 * - Android: `react-native-health-connect`
 *
 * Until those modules are linked, every call no-ops and reports "Coming soon".
 * Installing either package is enough for the detector below to start calling it.
 * A dev build can also pass its own adapter through `registerHealthAdapter`.
 */

export const HEALTH_PACKAGES = {
  ios: '@kingstinct/react-native-healthkit',
  android: 'react-native-health-connect',
} as const;

const DIETARY_WATER = 'HKQuantityTypeIdentifierDietaryWater';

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
let detected: HealthWaterAdapter | null | undefined;

/** Test hook and escape hatch for a dev build that links HealthKit or Health Connect itself. */
export function registerHealthAdapter(adapter: HealthWaterAdapter | null): void {
  registered = adapter;
  detected = undefined;
}

function loadModule(name: string): Record<string, unknown> | null {
  try {
    // Non-literal require so Metro does not try to bundle a package that is not installed.
    const req = require as (id: string) => unknown;
    const loaded = req(name);
    return loaded && typeof loaded === 'object' ? (loaded as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function detectHealthKit(): HealthWaterAdapter | null {
  const mod = loadModule(HEALTH_PACKAGES.ios);
  if (!mod || typeof mod.requestAuthorization !== 'function' || typeof mod.saveQuantitySample !== 'function') return null;
  const isHealthDataAvailable = mod.isHealthDataAvailable;
  const requestAuthorization = mod.requestAuthorization as (opts: object) => Promise<boolean>;
  const queryQuantitySamples = mod.queryQuantitySamples as ((id: string, opts: object) => Promise<{ quantity?: number }[]>) | undefined;
  const saveQuantitySample = mod.saveQuantitySample as (id: string, unit: string, value: number, range: { start: Date; end: Date }) => Promise<unknown>;
  return {
    async isAvailable() {
      if (typeof isHealthDataAvailable !== 'function') return true;
      return Boolean(await (isHealthDataAvailable as () => boolean | Promise<boolean>)());
    },
    async requestPermissions() {
      const ok = await requestAuthorization({ toRead: [DIETARY_WATER], toShare: [DIETARY_WATER] });
      return ok !== false;
    },
    async readWaterMl(from, to) {
      if (typeof queryQuantitySamples !== 'function') return 0;
      const samples = await queryQuantitySamples(DIETARY_WATER, {
        unit: 'ml',
        filter: { date: { startDate: from, endDate: to } },
      });
      return samples.reduce((sum, sample) => sum + (typeof sample.quantity === 'number' ? sample.quantity : 0), 0);
    },
    async writeWaterMl(sample) {
      await saveQuantitySample(DIETARY_WATER, 'ml', sample.ml, { start: sample.start, end: sample.end });
    },
  };
}

function detectHealthConnect(): HealthWaterAdapter | null {
  const mod = loadModule(HEALTH_PACKAGES.android);
  if (!mod || typeof mod.initialize !== 'function' || typeof mod.insertRecords !== 'function') return null;
  const initialize = mod.initialize as () => Promise<boolean>;
  const requestPermission = mod.requestPermission as ((perms: object[]) => Promise<unknown>) | undefined;
  const readRecords = mod.readRecords as ((type: string, opts: object) => Promise<{ records?: { volume?: { inMilliliters?: number } }[] }>) | undefined;
  const insertRecords = mod.insertRecords as (records: object[]) => Promise<unknown>;
  return {
    async isAvailable() {
      return Boolean(await initialize());
    },
    async requestPermissions() {
      await initialize();
      if (typeof requestPermission !== 'function') return false;
      await requestPermission([
        { accessType: 'read', recordType: 'Hydration' },
        { accessType: 'write', recordType: 'Hydration' },
      ]);
      return true;
    },
    async readWaterMl(from, to) {
      if (typeof readRecords !== 'function') return 0;
      const result = await readRecords('Hydration', {
        timeRangeFilter: { operator: 'between', startTime: from.toISOString(), endTime: to.toISOString() },
      });
      return (result.records ?? []).reduce((sum, record) => sum + (record.volume?.inMilliliters ?? 0), 0);
    },
    async writeWaterMl(sample) {
      await insertRecords([
        {
          recordType: 'Hydration',
          startTime: sample.start.toISOString(),
          endTime: sample.end.toISOString(),
          volume: { unit: 'milliliters', value: sample.ml },
        },
      ]);
    },
  };
}

async function resolveAdapter(): Promise<HealthWaterAdapter | null> {
  if (registered) return registered;
  if (detected !== undefined) return detected;
  try {
    if (Platform.OS === 'ios') detected = detectHealthKit();
    else if (Platform.OS === 'android') detected = detectHealthConnect();
    else detected = null;
  } catch {
    detected = null;
  }
  return detected;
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
