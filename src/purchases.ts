import { Linking, Platform } from 'react-native';
import {
  ErrorCode,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  isUserCancelledError,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  showManageSubscriptionsIOS,
  type Purchase,
} from 'expo-iap';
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
  getPaywallPlansSync,
  hasLiveProducts,
  hydrateProductCatalog,
  subscribeCatalog,
} from './productCatalog';

let started = false;
let connectionReady: Promise<boolean> | null = null;
let proCache = false;
const listeners = new Set<(pro: boolean) => void>();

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
  try {
    const purchases = await getAvailablePurchases();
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
  try {
    await finishTransaction({ purchase, isConsumable: false });
  } catch {
    // Already finished is fine.
  }
  notify(true);
  return true;
}

async function fetchAndCacheProducts(): Promise<void> {
  try {
    const { fetchProducts } = await import('expo-iap');
    const subs = await fetchProducts({ skus: [...SUBSCRIPTION_SKUS], type: 'subs' });
    const lifetime = await fetchProducts({ skus: [PRODUCT_IDS.lifetime], type: 'in-app' });
    const rows = [...(subs ?? []), ...(lifetime ?? [])];
    if (rows.length) applyFetchedProducts(rows);
  } catch {
    // Products may be unavailable until App Store Connect is wired.
  }
}

/**
 * Connects to StoreKit / Play Billing and prefetches the product catalog.
 * Safe to call once at launch — never blocks the UI thread / first paint.
 */
export function initPurchases(): void {
  if (started || Platform.OS === 'web') return;
  started = true;
  purchaseUpdatedListener((purchase) => {
    void grantAndFinish(purchase).then((ok) => {
      if (ok) void track('purchase_completed', { product_id: purchase.productId });
    });
  });
  purchaseErrorListener((error) => {
    if (!isUserCancelledError(error) && error.code !== ErrorCode.UserCancelled) {
      if (__DEV__) console.warn('Pondly IAP error', error.code, error.message);
    }
  });
  connectionReady = (async () => {
    try {
      // Restore last known localized prices before talking to the store.
      await hydrateProductCatalog();
      await initConnection();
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
    try {
      await showManageSubscriptionsIOS();
      return;
    } catch {
      // fall through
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
    const updateSub = purchaseUpdatedListener((purchase) => {
      if (purchase.productId !== sku && !ALL_PRO_SKUS.includes(purchase.productId as ProductId)) return;
      void grantAndFinish(purchase).then((ok) => {
        if (ok) {
          void track('purchase_completed', { product_id: purchase.productId });
          finish('purchased');
        }
      });
    });
    const errorSub = purchaseErrorListener((error) => {
      if (isUserCancelledError(error) || error.code === ErrorCode.UserCancelled) finish('cancelled');
      else finish('unavailable');
    });
    void requestPurchase({
      request: {
        apple: { sku },
        google: { skus: [sku] },
      },
      type: sku === PRODUCT_IDS.lifetime ? 'in-app' : 'subs',
    }).catch((error: unknown) => {
      if (isUserCancelledError(error)) finish('cancelled');
      else finish('unavailable');
    });
  });
}

export async function restore(): Promise<boolean> {
  if (!started) return false;
  try {
    await restorePurchases();
    const ok = await refreshEntitlement();
    if (ok) void track('purchase_restored', {});
    return ok;
  } catch {
    return false;
  }
}

export async function planState(): Promise<PlanState> {
  if (!started) return { pro: false, payingRecurring: false, lifetime: false };
  try {
    const purchases = await getAvailablePurchases();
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
 * Call after first render; never required for paywall first paint.
 * Safe to call again from Continue when the first fetch missed.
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
