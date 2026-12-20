import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { pickOfferToken } from './androidBilling';

const PRO_CACHE_KEY = 'pondly.pro.cached.v1';
/** Google Play subscription offer tokens by SKU (filled from fetchProducts; required to buy a sub on Android). */
const offerTokens: Partial<Record<string, string>> = {};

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
let entitlementChecked = false;
const listeners = new Set<(pro: boolean) => void>();

function notify(pro: boolean) {
  proCache = pro;
  void AsyncStorage.setItem(PRO_CACHE_KEY, pro ? '1' : '0').catch(() => {});
  listeners.forEach((cb) => cb(pro));
}

/**
 * Last known Pro answer, read at launch so a paying Android user never sees an ad (App-Open / banner)
 * in the window before the Play Billing connection answers. The live store answer always overrides it.
 */
async function hydrateProCache(): Promise<void> {
  try {
    const v = await AsyncStorage.getItem(PRO_CACHE_KEY);
    if (v === '1' && !entitlementChecked && !proCache) {
      proCache = true;
      listeners.forEach((cb) => cb(true));
    }
  } catch {
    // ignore
  }
}

function toEntitlement(p: Purchase) {
  return {
    productId: p.productId,
    purchaseState: p.purchaseState,
    isSuspendedAndroid: 'isSuspendedAndroid' in p ? ((p as { isSuspendedAndroid?: boolean | null }).isSuspendedAndroid ?? null) : null,
    expirationDateIOS: 'expirationDateIOS' in p ? (p.expirationDateIOS ?? null) : null,
  };
}

async function refreshEntitlement(): Promise<boolean> {
  if (!started) return false;
  try {
    const purchases = await getAvailablePurchases();
    const pro = hasProEntitlement(purchases.map(toEntitlement));
    entitlementChecked = true;
    notify(pro);
    // Play refunds purchases that are not acknowledged within 3 days: acknowledge any active Pro purchase we see.
    for (const p of purchases) {
      if (ALL_PRO_SKUS.includes(p.productId as ProductId) && 'isAcknowledgedAndroid' in p && (p as { isAcknowledgedAndroid?: boolean | null }).isAcknowledgedAndroid === false) {
        try { await finishTransaction({ purchase: p, isConsumable: false }); } catch { /* retried next launch */ }
      }
    }
    return pro;
  } catch {
    return proCache;
  }
}

async function grantAndFinish(purchase: Purchase): Promise<boolean> {
  const pro = ALL_PRO_SKUS.includes(purchase.productId as ProductId);
  if (!pro) return false;
  // Play "pending" purchases (cash / delayed payment methods) are not entitled yet.
  if (purchase.purchaseState === 'pending') return false;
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
    for (const s of subs ?? []) {
      const sid = (s as { id?: string; productId?: string }).id ?? (s as { productId?: string }).productId;
      const token = pickOfferToken((s as { subscriptionOffers?: Parameters<typeof pickOfferToken>[0] }).subscriptionOffers);
      if (sid && token) offerTokens[sid] = token;
    }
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
  void hydrateProCache();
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

/** Opens the store's subscription management (App Store sheet on iOS, Google Play subscriptions on Android). */
export async function openCustomerCenter(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Linking.openURL('https://play.google.com/store/account/subscriptions?package=com.samay.pondly');
    } catch {
      // ignore
    }
    return;
  }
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
  // Google Play needs an offerToken to buy a subscription base plan.
  const isSub = sku !== PRODUCT_IDS.lifetime;
  let google: { skus: string[]; subscriptionOffers?: { sku: string; offerToken: string }[] } = { skus: [sku] };
  if (Platform.OS === 'android' && isSub) {
    if (!offerTokens[sku]) await fetchAndCacheProducts();
    const offerToken = offerTokens[sku];
    if (!offerToken) return 'unavailable';
    google = { skus: [sku], subscriptionOffers: [{ sku, offerToken }] };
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
        google,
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
