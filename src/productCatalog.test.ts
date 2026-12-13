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
  getPaywallPlansSync,
  hasLiveProducts,
  subscribeCatalog,
} from './productCatalog';
import { PRODUCT_IDS } from './products';

describe('product catalog / instant paywall prices', () => {
  beforeEach(() => {
    __resetCatalogForTests();
  });

  it('renders all four plans synchronously from hard-coded USD fallback', () => {
    const plans = getPaywallPlansSync();
    expect(plans.map((p) => p.id)).toEqual(['weekly', 'monthly', 'annual', 'lifetime']);
    expect(plans.find((p) => p.id === 'weekly')?.price).toBe('$2.99 / week');
    expect(plans.find((p) => p.id === 'monthly')?.price).toBe('$5.99 / month');
    expect(plans.find((p) => p.id === 'annual')?.price).toBe('$29.99 / year');
    expect(plans.find((p) => p.id === 'annual')?.trial).toBe(true);
    expect(plans.find((p) => p.id === 'lifetime')?.price).toBe('$39.99');
    expect(plans.every((p) => p.fromStore === false)).toBe(true);
    expect(hasLiveProducts()).toBe(false);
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

    expect(seen[0]).toEqual(['$2.99 / week', '$5.99 / month', '$29.99 / year', '$39.99']);
    expect(seen.at(-1)).toEqual(['$2.99 / week', '$5.99 / month', '$29.99 / year', '$39.99']);
    expect(getPaywallPlansSync().find((p) => p.id === 'annual')?.fromStore).toBe(true);
    expect(getPaywallPlansSync().find((p) => p.id === 'annual')?.trial).toBe(true);
    unsub();
  });

  it('keeps fallback prices for skus the fetch missed', () => {
    applyFetchedProducts([
      { id: PRODUCT_IDS.annual, displayPrice: '£24.99', currency: 'GBP', introductoryPricePaymentModeIOS: 'free-trial' },
    ]);
    const plans = getPaywallPlansSync();
    expect(plans.find((p) => p.id === 'annual')?.price).toBe('£24.99 / year');
    expect(plans.find((p) => p.id === 'annual')?.fromStore).toBe(true);
    expect(plans.find((p) => p.id === 'weekly')?.price).toBe('$2.99 / week');
    expect(plans.find((p) => p.id === 'weekly')?.fromStore).toBe(false);
  });
});
