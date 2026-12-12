/**
 * App Store Connect product IDs for Pondly Pro (from PRICING.md).
 * Paywall surfaces annual + monthly; weekly/lifetime still grant the Pro entitlement.
 */
export const PRODUCT_IDS = {
  weekly: 'pondly_pro_weekly',
  monthly: 'pondly_pro_monthly',
  annual: 'pondly_pro_annual',
  lifetime: 'pondly_pro_lifetime',
} as const;

export type ProductId = (typeof PRODUCT_IDS)[keyof typeof PRODUCT_IDS];
export type PaywallPlanId = 'annual' | 'monthly';

/** SKUs the custom paywall can buy. */
export const PAYWALL_PLANS: { id: PaywallPlanId; sku: ProductId; name: string; price: string; detail: string; badge?: string }[] = [
  { id: 'annual', sku: PRODUCT_IDS.annual, name: 'Annual', price: '$29.99 / year', detail: 'Just $2.50 a month', badge: 'Best value' },
  { id: 'monthly', sku: PRODUCT_IDS.monthly, name: 'Monthly', price: '$5.99 / month', detail: 'Cancel any time' },
];

export const SUBSCRIPTION_SKUS: ProductId[] = [PRODUCT_IDS.weekly, PRODUCT_IDS.monthly, PRODUCT_IDS.annual];
export const ALL_PRO_SKUS: ProductId[] = [...SUBSCRIPTION_SKUS, PRODUCT_IDS.lifetime];

export function skuForPlan(plan: PaywallPlanId): ProductId {
  return plan === 'monthly' ? PRODUCT_IDS.monthly : PRODUCT_IDS.annual;
}
