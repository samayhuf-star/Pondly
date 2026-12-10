import {
  HEALTH_PACKAGES,
  getHealthSyncStatus,
  healthConnectLabel,
  readWaterMl,
  registerHealthAdapter,
  requestHealthPermissions,
  writeWaterMl,
  type HealthWaterAdapter,
} from './healthSync';

const sample = { ml: 250, start: new Date('2026-06-15T15:00:00Z'), end: new Date('2026-06-15T15:01:00Z') };

afterEach(() => {
  registerHealthAdapter(null);
});

describe('health sync helper', () => {
  it('names the native packages and no-ops until they are linked', async () => {
    expect(HEALTH_PACKAGES.ios).toBe('@kingstinct/react-native-healthkit');
    expect(HEALTH_PACKAGES.android).toBe('react-native-health-connect');
    const status = await getHealthSyncStatus();
    expect(status.available).toBe(false);
    expect(status.label).toBe('Coming soon');
    expect(healthConnectLabel(status)).toBe('Coming soon');
    expect(await readWaterMl(sample.start, sample.end)).toBeNull();
    expect(await writeWaterMl(sample)).toBe(false);
    const asked = await requestHealthPermissions();
    expect(asked.available).toBe(false);
    expect(asked.label).toBe('Coming soon');
  });

  it('never dynamically requires the native health packages (Metro fatals on missing modules)', async () => {
    // Build 16 crashed on quick-add because detectHealthKit() called require(HEALTH_PACKAGES.ios).
    // This helper must stay adapter-only until those packages are installed.
    expect(await writeWaterMl(sample)).toBe(false);
    expect(await getHealthSyncStatus()).toMatchObject({ available: false, label: 'Coming soon' });
  });

  it('reads and writes through a registered adapter', async () => {
    const seen: number[] = [];
    const adapter: HealthWaterAdapter = {
      isAvailable: async () => true,
      requestPermissions: async () => true,
      readWaterMl: async () => 500,
      writeWaterMl: async (entry) => { seen.push(entry.ml); },
    };
    registerHealthAdapter(adapter);
    const status = await getHealthSyncStatus();
    expect(status.available).toBe(true);
    expect(status.canRead).toBe(true);
    expect(status.canWrite).toBe(true);
    expect(healthConnectLabel(status)).toBe('Connect Health');
    expect(await readWaterMl(sample.start, sample.end)).toBe(500);
    expect(await writeWaterMl(sample)).toBe(true);
    expect(seen).toEqual([250]);
    expect(await writeWaterMl({ ...sample, ml: 0 })).toBe(false);
  });

  it('stays unavailable when the adapter reports that health services are off', async () => {
    registerHealthAdapter({
      isAvailable: async () => false,
      requestPermissions: async () => false,
      readWaterMl: async () => 0,
      writeWaterMl: async () => {},
    });
    const status = await getHealthSyncStatus();
    expect(status.available).toBe(false);
    expect(status.label).toBe('Coming soon');
  });
});
