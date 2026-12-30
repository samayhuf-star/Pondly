/* eslint-disable import/first -- jest.mock must run before the module under test is imported */
const mockCalls: string[] = [];
let mockGranted = false;
let mockTags: Record<string, string> = {};

jest.mock('expo-notifications', () => ({ getPermissionsAsync: async () => ({ granted: mockGranted }) }));
jest.mock('react-native-onesignal', () => ({
  LogLevel: { Verbose: 6 },
  OneSignal: {
    Debug: { setLogLevel: () => {} },
    initialize: () => mockCalls.push('init'),
    User: {
      pushSubscription: { optIn: () => mockCalls.push('optIn'), optOut: () => mockCalls.push('optOut') },
      addTags: (t: Record<string, string>) => mockCalls.push(`add:${JSON.stringify(t)}`),
      getTags: async () => mockTags,
      removeTags: (k: string[]) => mockCalls.push(`remove:${k.join(',')}`),
    },
  },
}));

import { __resetPushNativeForTests, initPush, requestPushPermission, setPushTags } from './push.android';

const settle = () => new Promise((r) => setTimeout(r, 20));
const ON = { reminders_on: 'true', wake_hour: '7', sleep_hour: '22', reminder_count: '3' };
const ON_CALLS = ['optIn', 'add:{"reminders_on":"true"}'];

beforeEach(() => {
  mockCalls.length = 0;
  mockGranted = false;
  mockTags = {};
  __resetPushNativeForTests();
});

describe('OneSignal on Android', () => {
  it('is not contacted at app open, or while asking for permission', async () => {
    mockGranted = true;
    initPush();
    await expect(requestPushPermission()).resolves.toBe(false);
    await settle();
    expect(mockCalls).toEqual([]);
  });

  it('is not contacted when notifications are blocked or reminders are off', async () => {
    setPushTags(ON);
    await settle();
    mockGranted = true;
    setPushTags({ reminders_on: 'false' });
    await settle();
    expect(mockCalls).toEqual([]);
  });

  it('starts once when reminders are on and sends no hours or count', async () => {
    mockGranted = true;
    setPushTags({ reminders_on: 'true', reminder_count: '3' });
    setPushTags(ON);
    await settle();
    expect(mockCalls).toEqual(['init', ...ON_CALLS, ...ON_CALLS]);
  });

  it('unsubscribes when reminders are turned off, in order', async () => {
    mockGranted = true;
    setPushTags(ON);
    setPushTags({ reminders_on: 'false' });
    await settle();
    expect(mockCalls).toEqual(['init', ...ON_CALLS, 'add:{"reminders_on":"false"}', 'optOut']);
  });

  it('removes the old labels that are still stored', async () => {
    mockGranted = true;
    mockTags = { reminders_on: 'true', wake_hour: '7', sleep_hour: '22', reminder_count: '3' };
    setPushTags(ON);
    await settle();
    expect(mockCalls).toContain('remove:wake_hour,sleep_hour,reminder_count');
  });
});
