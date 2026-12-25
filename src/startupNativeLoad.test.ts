/* eslint-disable import/first -- jest.mock must run before the module under test is imported */
jest.mock('expo-iap', () => {
  throw new Error('expo-iap native module missing');
});

jest.mock('react-native-onesignal', () => {
  throw new Error('OneSignal native module missing');
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
  },
}));

import { initPurchases, prefetchProducts } from './purchases';
import { initPush, requestPushPermission } from './push';

describe('native module load failures', () => {
  it('lets purchases and push init fail closed without throwing', async () => {
    expect(() => initPurchases()).not.toThrow();
    expect(() => initPush()).not.toThrow();
    await expect(prefetchProducts()).resolves.toBeUndefined();
    await expect(requestPushPermission()).resolves.toBe(false);
  });
});
