// Web preview only: StoreKit / Play Billing are not available in the browser.
import type { PlanState } from './entitlement';
import type { ProductId } from './products';
export type { PlanState };
export { PRODUCT_IDS } from './products';
export {
  getLivePaywallPlans,
  getPaywallPlansSync,
  hasLiveProducts,
  hydrateProductCatalog,
  subscribeCatalog,
} from './productCatalog';

export function initPurchases(): void {}
export function onProChange(cb: (pro: boolean) => void): () => void { cb(false); return () => {}; }
export async function openCustomerCenter(): Promise<void> {}
export function setAttributes(_attrs: Record<string, string | null>): void {}
export async function isPro(): Promise<boolean> { return false; }
export async function showPaywall(): Promise<'purchased' | 'cancelled' | 'unavailable'> { return 'unavailable'; }
export async function purchasePlan(_sku: ProductId): Promise<'purchased' | 'cancelled' | 'unavailable'> { return 'unavailable'; }
export async function restore(): Promise<boolean> { return false; }
export async function planState(): Promise<PlanState> { return { pro: false, payingRecurring: false, lifetime: false }; }
export async function buyLifetime(): Promise<'purchased' | 'cancelled' | 'unavailable'> { return 'unavailable'; }
export async function prefetchProducts(): Promise<void> {
  const { hydrateProductCatalog } = await import('./productCatalog');
  await hydrateProductCatalog();
}
