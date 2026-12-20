/**
 * Android-only RevenueCat SDK adapter (Google Play + Amazon Appstore; Samsung/Huawei stay AdMob-only).
 * iOS never loads or invokes this module — iOS keeps its existing expo-iap path 100% untouched.
 */
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import type { PlanState } from './entitlement';
import { PRODUCT_IDS, type ProductId } from './products';

export type AndroidStore = 'play' | 'amazon' | 'samsung' | 'huawei';

export const RC_ENTITLEMENT_ID = 'pro';
const RC_ANDROID_KEY = process.env.EXPO_PUBLIC_RC_ANDROID_KEY || 'goog_GzbuwJlulmzRIRmdSLFHxalWQsU';
const RC_AMAZON_KEY = process.env.EXPO_PUBLIC_RC_AMAZON_KEY || 'amzn_XeCwPoEilsYrQEfiswCWiIEonOm';

export function getAndroidStore(): AndroidStore {
  const raw = (process.env.EXPO_PUBLIC_STORE ?? '').trim().toLowerCase();
  if (raw === 'amazon' || process.env.EXPO_PUBLIC_USE_AMAZON === 'true') return 'amazon';
  if (raw === 'samsung') return 'samsung';
  if (raw === 'huawei') return 'huawei';
  return 'play';
}

export function isAndroidStoreBillingSupported(): boolean {
  const store = getAndroidStore();
  return store === 'play' || store === 'amazon';
}

export function getAndroidManageSubscriptionsUrl(): string {
  if (getAndroidStore() === 'amazon') {
    return 'https://www.amazon.com/gp/mas/your-account/myapps';
  }
  return 'https://play.google.com/store/account/subscriptions?package=com.samay.pondly';
}

let configured = false;
let packagesBySku: Partial<Record<ProductId, PurchasesPackage>> = {};

function skuForRcPackage(pkg: PurchasesPackage): ProductId | null {
  const id = (pkg.identifier || '').toLowerCase();
  const pt = String(pkg.packageType || '').toUpperCase();
  const prodId = (pkg.product?.identifier || '').split(':')[0].toLowerCase();
  if (id === '$rc_weekly' || pt === 'WEEKLY' || prodId === PRODUCT_IDS.weekly) return PRODUCT_IDS.weekly;
  if (id === '$rc_monthly' || pt === 'MONTHLY' || prodId === PRODUCT_IDS.monthly) return PRODUCT_IDS.monthly;
  if (id === '$rc_annual' || pt === 'ANNUAL' || prodId === PRODUCT_IDS.annual) return PRODUCT_IDS.annual;
  if (id === '$rc_lifetime' || pt === 'LIFETIME' || prodId === PRODUCT_IDS.lifetime) return PRODUCT_IDS.lifetime;
  return null;
}

function hasEntitlement(info: CustomerInfo | null | undefined): boolean {
  return Boolean(info?.entitlements?.active?.[RC_ENTITLEMENT_ID]);
}

function planStateFromCustomerInfo(info: CustomerInfo | null | undefined): PlanState {
  const ent = info?.entitlements?.active?.[RC_ENTITLEMENT_ID];
  if (!ent) return { pro: false, payingRecurring: false, lifetime: false };
  const prodId = (ent.productIdentifier || '').split(':')[0];
  const lifetime = prodId === PRODUCT_IDS.lifetime || ent.expirationDate === null;
  return { pro: true, payingRecurring: !lifetime, lifetime };
}

async function loadPurchases() {
  const mod = await import('react-native-purchases');
  return mod;
}

export async function configureAndroidRevenueCat(onPro: (pro: boolean) => void): Promise<boolean> {
  if (!isAndroidStoreBillingSupported()) {
    onPro(false);
    return false;
  }
  if (configured) return true;
  const store = getAndroidStore();
  const apiKey = store === 'amazon' ? RC_AMAZON_KEY : RC_ANDROID_KEY;
  if (!apiKey) return false;
  const { default: Purchases, LOG_LEVEL } = await loadPurchases();
  if (__DEV__) {
    try { void Purchases.setLogLevel(LOG_LEVEL.DEBUG); } catch { /* ignore */ }
  }
  Purchases.configure(store === 'amazon' ? { apiKey, useAmazon: true } : { apiKey });
  configured = true;
  Purchases.addCustomerInfoUpdateListener((info: CustomerInfo) => {
    onPro(hasEntitlement(info));
  });
  return true;
}

export async function fetchAndroidCatalogRows(): Promise<{
  id: string;
  displayPrice: string;
  currency: string;
  subscriptionOffers?: { type?: string | null; displayPrice?: string | null }[];
}[]> {
  if (!isAndroidStoreBillingSupported() || !configured) return [];
  const { default: Purchases } = await loadPurchases();
  const offerings = await Purchases.getOfferings();
  const avail = offerings.current?.availablePackages ?? [];
  const rows: {
    id: string;
    displayPrice: string;
    currency: string;
    subscriptionOffers?: { type?: string | null; displayPrice?: string | null }[];
  }[] = [];
  const nextMap: Partial<Record<ProductId, PurchasesPackage>> = {};
  for (const pkg of avail) {
    const sku = skuForRcPackage(pkg);
    if (!sku) continue;
    nextMap[sku] = pkg;
    const intro = pkg.product?.introPrice;
    const hasFreeTrial = Boolean(intro && intro.price === 0);
    rows.push({
      id: sku,
      displayPrice: pkg.product?.priceString || '',
      currency: pkg.product?.currencyCode || 'USD',
      subscriptionOffers: hasFreeTrial ? [{ type: 'introductory', displayPrice: intro?.priceString ?? '$0.00' }] : [],
    });
  }
  packagesBySku = nextMap;
  return rows;
}

export async function refreshAndroidEntitlement(): Promise<boolean> {
  if (!isAndroidStoreBillingSupported() || !configured) return false;
  const { default: Purchases } = await loadPurchases();
  const info = await Purchases.getCustomerInfo();
  return hasEntitlement(info);
}

export async function getAndroidPlanState(): Promise<PlanState> {
  if (!isAndroidStoreBillingSupported() || !configured) {
    return { pro: false, payingRecurring: false, lifetime: false };
  }
  const { default: Purchases } = await loadPurchases();
  const info = await Purchases.getCustomerInfo();
  return planStateFromCustomerInfo(info);
}

export async function purchaseAndroidPlan(
  sku: ProductId,
): Promise<'purchased' | 'cancelled' | 'unavailable'> {
  if (!isAndroidStoreBillingSupported() || !configured) return 'unavailable';
  if (!packagesBySku[sku]) {
    try { await fetchAndroidCatalogRows(); } catch { /* ignore */ }
  }
  const pkg = packagesBySku[sku];
  if (!pkg) return 'unavailable';
  const { default: Purchases, PURCHASES_ERROR_CODE } = await loadPurchases();
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return hasEntitlement(customerInfo) ? 'purchased' : 'unavailable';
  } catch (err: unknown) {
    const e = err as { userCancelled?: boolean; code?: string };
    if (e?.userCancelled || e?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) {
      return 'cancelled';
    }
    return 'unavailable';
  }
}

export async function restoreAndroidPurchases(): Promise<boolean> {
  if (!isAndroidStoreBillingSupported() || !configured) return false;
  const { default: Purchases } = await loadPurchases();
  const info = await Purchases.restorePurchases();
  return hasEntitlement(info);
}
