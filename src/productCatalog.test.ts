/* eslint-disable import/first -- jest.mock must run before the module under test is imported */
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
  },
}));

import {
  __resetCatalogForTests,
  __setCatalogForTests,
  applyFetchedProducts,
  getLivePaywallPlans,
  getPaywallPlansSync,
  hasLiveProducts,
  subscribeCatalog,
} from './productCatalog';
import { PAYWALL_PLANS, PRODUCT_IDS } from './products';

const HARDCODED_USD = ['$2.99', '$5.99', '$29.99', '$39.99', '$2.50'];

describe('product catalog / paywall prices', () => {
  beforeEach(() => {
    __resetCatalogForTests();
  });

  it('does not expose hardcoded USD prices before StoreKit returns products', () => {
    const plans = getPaywallPlansSync();
    expect(plans.map((p) => p.id)).toEqual(['weekly', 'monthly', 'annual', 'lifetime']);
    expect(plans.every((p) => p.price === '')).toBe(true);
    expect(plans.every((p) => p.fromStore === false)).toBe(true);
    expect(getLivePaywallPlans()).toEqual([]);
    expect(hasLiveProducts()).toBe(false);
    const serialized = JSON.stringify({ plans, PAYWALL_PLANS });
    for (const usd of HARDCODED_USD) {
      expect(serialized).not.toContain(usd);
    }
  });

  it('reads cached store prices synchronously without awaiting a fetch', () => {
    __setCatalogForTests({
      [PRODUCT_IDS.weekly]: {
        productId: PRODUCT_IDS.weekly,
        localizedPrice: '€2,99',
        currency: 'EUR',
        hasIntroOffer: false,
      },
      [PRODUCT_IDS.monthly]: {
        productId: PRODUCT_IDS.monthly,
        localizedPrice: '€5,99',
        currency: 'EUR',
        hasIntroOffer: false,
      },
      [PRODUCT_IDS.annual]: {
        productId: PRODUCT_IDS.annual,
        localizedPrice: '€29,99',
        currency: 'EUR',
        hasIntroOffer: true,
        introPrice: '€0,00',
      },
      [PRODUCT_IDS.lifetime]: {
        productId: PRODUCT_IDS.lifetime,
        localizedPrice: '€39,99',
        currency: 'EUR',
        hasIntroOffer: false,
      },
    });
    const plans = getPaywallPlansSync();
    expect(plans.find((p) => p.id === 'weekly')?.price).toBe('€2,99 / week');
    expect(plans.find((p) => p.id === 'annual')?.price).toBe('€29,99 / year');
    expect(plans.find((p) => p.id === 'annual')?.trial).toBe(true);
    expect(plans.find((p) => p.id === 'lifetime')?.price).toBe('€39,99');
    expect(plans.every((p) => p.fromStore)).toBe(true);
    expect(hasLiveProducts()).toBe(true);
    expect(getLivePaywallPlans()).toHaveLength(4);
  });

  it('swaps prices in place when the store fetch resolves', () => {
    const seen: string[][] = [];
    seen.push(getPaywallPlansSync().map((p) => p.price));
    const unsub = subscribeCatalog(() => {
      seen.push(getPaywallPlansSync().map((p) => p.price));
    });

    applyFetchedProducts([
      { id: PRODUCT_IDS.weekly, displayPrice: '$2.99', currency: 'USD' },
      { id: PRODUCT_IDS.monthly, displayPrice: '$5.99', currency: 'USD' },
      {
        id: PRODUCT_IDS.annual,
        displayPrice: '$29.99',
        currency: 'USD',
        introductoryPriceIOS: '$0.00',
        introductoryPricePaymentModeIOS: 'free-trial',
      },
      { id: PRODUCT_IDS.lifetime, displayPrice: '$39.99', currency: 'USD' },
    ]);

    expect(seen[0]).toEqual(['', '', '', '']);
    expect(seen.at(-1)).toEqual(['$2.99 / week', '$5.99 / month', '$29.99 / year', '$39.99']);
    expect(getPaywallPlansSync().find((p) => p.id === 'annual')?.fromStore).toBe(true);
    expect(getPaywallPlansSync().find((p) => p.id === 'annual')?.trial).toBe(true);
    unsub();
  });

  it('leaves missing skus without a price instead of filling USD fallbacks', () => {
    applyFetchedProducts([
      { id: PRODUCT_IDS.annual, displayPrice: '£24.99', currency: 'GBP', introductoryPricePaymentModeIOS: 'free-trial' },
    ]);
    const plans = getPaywallPlansSync();
    expect(plans.find((p) => p.id === 'annual')?.price).toBe('£24.99 / year');
    expect(plans.find((p) => p.id === 'annual')?.fromStore).toBe(true);
    expect(plans.find((p) => p.id === 'weekly')?.price).toBe('');
    expect(plans.find((p) => p.id === 'weekly')?.fromStore).toBe(false);
    expect(getLivePaywallPlans().map((p) => p.id)).toEqual(['annual']);
  });
});
