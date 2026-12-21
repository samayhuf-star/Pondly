import { Linking, Platform } from 'react-native';
import type { Purchase } from 'expo-iap';
import { hasProEntitlement, planStateFromPurchases, type PlanState } from './entitlement';
import { ALL_PRO_SKUS, PRODUCT_IDS, SUBSCRIPTION_SKUS, type ProductId } from './products';
import {
  applyFetchedProducts,
  hasLiveProducts,
  hydrateProductCatalog,
} from './productCatalog';
import { track } from './analytics';

export type { PlanState };
export { PRODUCT_IDS };
export {
  getLivePaywallPlans,
  getPaywallPlansSync,
  hasLiveProducts,
  hydrateProductCatalog,
  subscribeCatalog,
} from './productCatalog';

type IapModule = typeof import('expo-iap');

let started = false;
let connectionReady: Promise<boolean> | null = null;
let proCache = false;
const listeners = new Set<(pro: boolean) => void>();
let iapModule: IapModule | null | undefined;

/** Load StoreKit bindings only when needed so a missing native module cannot abort launch. */
function loadIap(): IapModule | null {
  if (iapModule !== undefined) return iapModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    iapModule = require('expo-iap') as IapModule;
  } catch {
    iapModule = null;
  }
  return iapModule;
}

function notify(pro: boolean) {
  proCache = pro;
  listeners.forEach((cb) => cb(pro));
}

function toEntitlement(p: Purchase) {
  return {
    productId: p.productId,
    purchaseState: p.purchaseState,
    expirationDateIOS: 'expirationDateIOS' in p ? (p.expirationDateIOS ?? null) : null,
  };
}

async function refreshEntitlement(): Promise<boolean> {
  if (!started) return false;
  const iap = loadIap();
  if (!iap) return proCache;
  try {
    const purchases = await iap.getAvailablePurchases();
    const pro = hasProEntitlement(purchases.map(toEntitlement));
    notify(pro);
    return pro;
  } catch {
    return proCache;
  }
}

async function grantAndFinish(purchase: Purchase): Promise<boolean> {
  const pro = ALL_PRO_SKUS.includes(purchase.productId as ProductId);
  if (!pro) return false;
  const iap = loadIap();
  if (iap) {
    try {
      await iap.finishTransaction({ purchase, isConsumable: false });
    } catch {
      // Already finished is fine.
    }
  }
  notify(true);
  return true;
}

async function fetchAndCacheProducts(): Promise<void> {
  const iap = loadIap();
  if (!iap) return;
  try {
    const subs = await iap.fetchProducts({ skus: [...SUBSCRIPTION_SKUS], type: 'subs' });
    const lifetime = await iap.fetchProducts({ skus: [PRODUCT_IDS.lifetime], type: 'in-app' });
    const rows = [...(subs ?? []), ...(lifetime ?? [])];
    if (rows.length) applyFetchedProducts(rows);
  } catch {
    // Products may be unavailable until the store catalog is reachable.
  }
}

/**
 * Connects to StoreKit / Play Billing and prefetches the product catalog.
 * Safe to call once at launch — never blocks the UI thread / first paint.
 */
export function initPurchases(): void {
  if (started || Platform.OS === 'web') return;
  const iap = loadIap();
  if (!iap) return;
  started = true;
  try {
    iap.purchaseUpdatedListener((purchase) => {
      void grantAndFinish(purchase).then((ok) => {
        if (ok) void track('purchase_completed', { product_id: purchase.productId });
      });
    });
    iap.purchaseErrorListener((error) => {
      if (!iap.isUserCancelledError(error) && error.code !== iap.ErrorCode.UserCancelled) {
        if (__DEV__) console.warn('Pondly IAP error', error.code, error.message);
      }
    });
  } catch (e) {
    started = false;
    if (__DEV__) console.warn('Pondly: store listeners failed', e);
    return;
  }
  connectionReady = (async () => {
    try {
      // Restore last known localized prices before talking to the store.
      await hydrateProductCatalog();
      await iap.initConnection();
      await fetchAndCacheProducts();
      await refreshEntitlement();
      return true;
    } catch (e) {
      if (__DEV__) console.warn('Pondly: store connection failed', e);
      started = false;
      return false;
    }
  })();
}

export function onProChange(cb: (pro: boolean) => void): () => void {
  listeners.add(cb);
  cb(proCache);
  return () => { listeners.delete(cb); };
}

/** Opens Apple’s subscription management sheet (or the subscriptions URL as fallback). */
export async function openCustomerCenter(): Promise<void> {
  if (Platform.OS === 'ios') {
    const iap = loadIap();
    if (iap) {
      try {
        await iap.showManageSubscriptionsIOS();
        return;
      } catch {
        // fall through
      }
    }
  }
  try {
    await Linking.openURL('https://apps.apple.com/account/subscriptions');
  } catch {
    // ignore
  }
}

/** No-op stub kept so older call sites compile; attributes live in analytics/OneSignal now. */
export function setAttributes(_attrs: Record<string, string | null>): void {}

export async function isPro(): Promise<boolean> {
  if (!started) return proCache;
  return refreshEntitlement();
}

/**
 * @deprecated Prefer purchasePlan from the custom paywall. Kept for Forecast unlock flow.
 * Opens a purchase of the annual plan (best value).
 */
export async function showPaywall(): Promise<'purchased' | 'cancelled' | 'unavailable'> {
  return purchasePlan(PRODUCT_IDS.annual);
}

/** Buys a specific Pondly Pro SKU via StoreKit. */
export async function purchasePlan(sku: ProductId): Promise<'purchased' | 'cancelled' | 'unavailable'> {
  if (!started && Platform.OS !== 'web') {
    // Cold path: kick connection and wait once before giving up.
    initPurchases();
  }
  if (connectionReady) {
    const ok = await connectionReady;
    if (!ok && !started) return 'unavailable';
  }
  if (!started) return 'unavailable';
  const iap = loadIap();
  if (!iap) return 'unavailable';
  // Retry catalog fetch on Continue when store prices never landed.
  if (!hasLiveProducts()) {
    await prefetchProducts();
  }
  void track('purchase_started', { product_id: sku });
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: 'purchased' | 'cancelled' | 'unavailable') => {
      if (settled) return;
      settled = true;
      updateSub.remove();
      errorSub.remove();
      resolve(result);
    };
    const updateSub = iap.purchaseUpdatedListener((purchase) => {
      if (purchase.productId !== sku && !ALL_PRO_SKUS.includes(purchase.productId as ProductId)) return;
      void grantAndFinish(purchase).then((ok) => {
        if (ok) {
          void track('purchase_completed', { product_id: purchase.productId });
          finish('purchased');
        }
      });
    });
    const errorSub = iap.purchaseErrorListener((error) => {
      if (iap.isUserCancelledError(error) || error.code === iap.ErrorCode.UserCancelled) finish('cancelled');
      else finish('unavailable');
    });
    void iap.requestPurchase({
      request: {
        apple: { sku },
        google: { skus: [sku] },
      },
      type: sku === PRODUCT_IDS.lifetime ? 'in-app' : 'subs',
    }).catch((error: unknown) => {
      if (iap.isUserCancelledError(error)) finish('cancelled');
      else finish('unavailable');
    });
  });
}

export async function restore(): Promise<boolean> {
  if (!started) return false;
  const iap = loadIap();
  if (!iap) return false;
  try {
    await iap.restorePurchases();
    const ok = await refreshEntitlement();
    if (ok) void track('purchase_restored', {});
    return ok;
  } catch {
    return false;
  }
}

export async function planState(): Promise<PlanState> {
  if (!started) return { pro: false, payingRecurring: false, lifetime: false };
  const iap = loadIap();
  if (!iap) return { pro: proCache, payingRecurring: false, lifetime: false };
  try {
    const purchases = await iap.getAvailablePurchases();
    return planStateFromPurchases(purchases.map(toEntitlement));
  } catch {
    return { pro: proCache, payingRecurring: false, lifetime: false };
  }
}

export async function buyLifetime(): Promise<'purchased' | 'cancelled' | 'unavailable'> {
  return purchasePlan(PRODUCT_IDS.lifetime);
}

/**
 * Prefetch product metadata into the module + AsyncStorage cache (best-effort).
 * Call after first render; never required for app launch.
 * Safe to call again from Continue / Retry when the first fetch missed.
 */
export async function prefetchProducts(): Promise<void> {
  if (Platform.OS === 'web') return;
  await hydrateProductCatalog();
  if (!started) initPurchases();
  if (connectionReady) {
    await connectionReady;
    if (hasLiveProducts()) return;
  }
  if (!started) return;
  await fetchAndCacheProducts();
}

/** Test helper: drop the cached native module so a later require can be retried. */
export function __resetPurchasesNativeForTests(): void {
  iapModule = undefined;
  started = false;
  connectionReady = null;
}
