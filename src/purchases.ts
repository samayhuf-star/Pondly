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
import { track } from './analytics';

export type { PlanState };
export { PRODUCT_IDS };

let started = false;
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

/** Connects to StoreKit / Play Billing. Safe to call once at launch. */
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
  void (async () => {
    try {
      await initConnection();
      await refreshEntitlement();
    } catch (e) {
      if (__DEV__) console.warn('Pondly: store connection failed', e);
      started = false;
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
  if (!started) return 'unavailable';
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

/** Prefetch product metadata (best-effort). */
export async function prefetchProducts(): Promise<void> {
  if (!started) return;
  try {
    const { fetchProducts } = await import('expo-iap');
    await fetchProducts({ skus: [...SUBSCRIPTION_SKUS], type: 'subs' });
    await fetchProducts({ skus: [PRODUCT_IDS.lifetime], type: 'in-app' });
  } catch {
    // Products may be unavailable until App Store Connect is wired.
  }
}
