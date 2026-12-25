/**
 * StoreKit product catalog for the paywall.
 *
 * Module-level cache + AsyncStorage so previously fetched StoreKit prices can
 * paint immediately. Hardcoded USD fallbacks are never shown.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ALL_PRO_SKUS,
  PAYWALL_PLANS,
  PRODUCT_IDS,
  type PaywallPlanId,
  type ProductId,
} from './products';

const STORAGE_KEY = 'pondly.products.v1';

export interface CachedProductInfo {
  productId: ProductId;
  /** Localized display price from the store (e.g. "$2.99"). */
  localizedPrice: string;
  currency: string;
  /** True when an introductory/free-trial offer is attached. */
  hasIntroOffer: boolean;
  introPrice?: string | null;
}

export interface PaywallPlanView {
  id: PaywallPlanId;
  sku: ProductId;
  name: string;
  price: string;
  detail: string;
  badge?: string;
  trial?: boolean;
  /** True when price came from StoreKit/Play (or a prior persisted fetch). */
  fromStore: boolean;
}

type CatalogSnapshot = Partial<Record<ProductId, CachedProductInfo>>;

let moduleCache: CatalogSnapshot = {};
let hydrated = false;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((cb) => {
    try { cb(); } catch { /* ignore listener errors */ }
  });
}

export function subscribeCatalog(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Synchronous read of the in-memory catalog (may be empty before hydrate/fetch). */
export function getCatalogSnapshot(): CatalogSnapshot {
  return moduleCache;
}

export function hasLiveProducts(): boolean {
  return ALL_PRO_SKUS.some((sku) => !!moduleCache[sku]?.localizedPrice);
}

function periodSuffix(id: PaywallPlanId): string {
  if (id === 'weekly') return ' / week';
  if (id === 'monthly') return ' / month';
  if (id === 'annual') return ' / year';
  return '';
}

function formatPrice(id: PaywallPlanId, localizedPrice: string): string {
  return `${localizedPrice}${periodSuffix(id)}`;
}

function fallbackDetail(id: PaywallPlanId, trial: boolean): string {
  const base = PAYWALL_PLANS.find((p) => p.id === id);
  if (!base) return '';
  if (id === 'annual' && !trial) return 'Billed once a year';
  return base.detail;
}

/**
 * Plans for the paywall UI — always synchronous.
 * Prices are included only when StoreKit (or a persisted StoreKit fetch) supplied them.
 * Missing store prices stay empty so the UI can show loading / retry instead of USD fallbacks.
 */
export function getPaywallPlansSync(): PaywallPlanView[] {
  return PAYWALL_PLANS.map((plan) => {
    const cached = moduleCache[plan.sku];
    if (cached?.localizedPrice) {
      const trial = plan.id === 'annual' ? cached.hasIntroOffer : false;
      return {
        id: plan.id,
        sku: plan.sku,
        name: plan.name,
        price: formatPrice(plan.id, cached.localizedPrice),
        detail: fallbackDetail(plan.id, trial),
        badge: plan.badge,
        trial,
        fromStore: true,
      };
    }
    return {
      id: plan.id,
      sku: plan.sku,
      name: plan.name,
      price: '',
      detail: plan.id === 'annual' ? 'Billed once a year' : plan.detail,
      badge: plan.badge,
      trial: false,
      fromStore: false,
    };
  });
}

/** Plans that have a live or previously fetched StoreKit price. */
export function getLivePaywallPlans(): PaywallPlanView[] {
  return getPaywallPlansSync().filter((plan) => plan.fromStore && plan.price.length > 0);
}

/** Merge StoreKit/Play product rows into the module cache (and persist). */
export function applyFetchedProducts(
  products: {
    id?: string | null;
    productId?: string | null;
    displayPrice?: string | null;
    currency?: string | null;
    introductoryPriceIOS?: string | null;
    introductoryPricePaymentModeIOS?: string | null;
    subscriptionOffers?: { type?: string | null; displayPrice?: string | null }[] | null;
  }[],
): void {
  let changed = false;
  for (const raw of products) {
    const id = (raw.id ?? raw.productId ?? '') as ProductId;
    if (!ALL_PRO_SKUS.includes(id)) continue;
    const localizedPrice = (raw.displayPrice ?? '').trim();
    if (!localizedPrice) continue;
    const currency = (raw.currency ?? '').trim();
    const introFromOffers = (raw.subscriptionOffers ?? []).some(
      (o) => o?.type === 'introductory',
    );
    const hasIntroOffer =
      !!raw.introductoryPriceIOS
      || raw.introductoryPricePaymentModeIOS === 'free-trial'
      || raw.introductoryPricePaymentModeIOS === 'pay-as-you-go'
      || introFromOffers;
    const next: CachedProductInfo = {
      productId: id,
      localizedPrice,
      currency,
      hasIntroOffer,
      introPrice: raw.introductoryPriceIOS ?? null,
    };
    const prev = moduleCache[id];
    if (
      !prev
      || prev.localizedPrice !== next.localizedPrice
      || prev.currency !== next.currency
      || prev.hasIntroOffer !== next.hasIntroOffer
    ) {
      moduleCache = { ...moduleCache, [id]: next };
      changed = true;
    }
  }
  if (changed) {
    notify();
    void persistCatalog();
  }
}

async function persistCatalog(): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(moduleCache));
  } catch {
    // Best-effort cache.
  }
}

/** Load persisted catalog into memory. Safe to call multiple times; non-blocking for UI. */
export async function hydrateProductCatalog(): Promise<void> {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as CatalogSnapshot;
    if (!parsed || typeof parsed !== 'object') return;
    const next: CatalogSnapshot = { ...moduleCache };
    let changed = false;
    for (const sku of ALL_PRO_SKUS) {
      const row = parsed[sku];
      if (row?.localizedPrice && !next[sku]) {
        next[sku] = row;
        changed = true;
      }
    }
    if (changed) {
      moduleCache = next;
      notify();
    }
  } catch {
    // Ignore corrupt cache.
  }
}

/** Test/helper: replace the in-memory catalog. */
export function __setCatalogForTests(snapshot: CatalogSnapshot): void {
  moduleCache = snapshot;
  hydrated = true;
  notify();
}

/** Test/helper: clear catalog state. */
export function __resetCatalogForTests(): void {
  moduleCache = {};
  hydrated = false;
  listeners.clear();
}

export { PRODUCT_IDS, STORAGE_KEY as PRODUCT_CATALOG_STORAGE_KEY };
