import { ALL_PRO_SKUS, PRODUCT_IDS, type ProductId } from './products';

/** Minimal purchase shape used for entitlement checks (testable without StoreKit). */
export interface EntitlementPurchase {
  productId: string;
  /** StoreKit purchase state when known. */
  purchaseState?: string | null;
  /** iOS subscription expiry in ms since epoch. Lifetime / missing = no expiry. */
  expirationDateIOS?: number | null;
  /** Android: subscription suspended because the renewal payment failed. */
  isSuspendedAndroid?: boolean | null;
}

export type PlanState = { pro: boolean; payingRecurring: boolean; lifetime: boolean; productId?: ProductId };

function isActive(p: EntitlementPurchase, nowMs: number): boolean {
  if (p.purchaseState && p.purchaseState !== 'purchased' && p.purchaseState !== 'unknown') return false;
  if (p.isSuspendedAndroid) return false;
  if (!ALL_PRO_SKUS.includes(p.productId as ProductId)) return false;
  if (p.productId === PRODUCT_IDS.lifetime) return true;
  if (p.expirationDateIOS == null) return true;
  return p.expirationDateIOS > nowMs;
}

/** True when any Pondly Pro SKU is currently active. */
export function hasProEntitlement(purchases: EntitlementPurchase[], nowMs = Date.now()): boolean {
  return purchases.some((p) => isActive(p, nowMs));
}

/** Summarize which plan the user is on from the store inventory. */
export function planStateFromPurchases(purchases: EntitlementPurchase[], nowMs = Date.now()): PlanState {
  const active = purchases.filter((p) => isActive(p, nowMs));
  if (active.length === 0) return { pro: false, payingRecurring: false, lifetime: false };
  const lifetime = active.some((p) => p.productId === PRODUCT_IDS.lifetime);
  const recurring = active.find((p) => p.productId !== PRODUCT_IDS.lifetime);
  const productId = (lifetime ? PRODUCT_IDS.lifetime : recurring?.productId) as ProductId | undefined;
  return {
    pro: true,
    lifetime,
    payingRecurring: !lifetime && !!recurring,
    productId,
  };
}

/** Streak milestones that should surface the paywall once. */
export const STREAK_PAYWALL_MILESTONES = [3, 7, 14, 30] as const;

export function nextStreakMilestone(streak: number, alreadyShown: number[]): number | null {
  for (const m of STREAK_PAYWALL_MILESTONES) {
    if (streak >= m && !alreadyShown.includes(m)) return m;
  }
  return null;
}
