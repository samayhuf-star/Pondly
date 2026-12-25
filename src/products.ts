/**
 * App Store Connect product IDs for Pondly Pro (from PRICING.md).
 * Do NOT use pondly_pro_yearly — annual is `pondly_pro_annual`.
 * Lifetime ASC numeric id: 6840389958 (product id string below).
 */
export const PRODUCT_IDS = {
  weekly: 'pondly_pro_weekly',
  monthly: 'pondly_pro_monthly',
  annual: 'pondly_pro_annual',
  /** Non-consumable. ASC product id 6840389958. */
  lifetime: 'pondly_pro_lifetime',
} as const;

export type ProductId = (typeof PRODUCT_IDS)[keyof typeof PRODUCT_IDS];
export type PaywallPlanId = 'weekly' | 'monthly' | 'annual' | 'lifetime';

/** All four plans on the custom paywall. Display prices come only from StoreKit. */
export const PAYWALL_PLANS: {
  id: PaywallPlanId;
  sku: ProductId;
  name: string;
  detail: string;
  badge?: string;
  trial?: boolean;
}[] = [
  { id: 'weekly', sku: PRODUCT_IDS.weekly, name: 'Weekly', detail: 'Flexible week to week' },
  { id: 'monthly', sku: PRODUCT_IDS.monthly, name: 'Monthly', detail: 'Cancel any time' },
  {
    id: 'annual',
    sku: PRODUCT_IDS.annual,
    name: 'Annual',
    detail: '7-day free trial (Annual only)',
    badge: 'Best value',
    trial: true,
  },
  { id: 'lifetime', sku: PRODUCT_IDS.lifetime, name: 'Lifetime', detail: 'One purchase, yours forever' },
];

export const SUBSCRIPTION_SKUS: ProductId[] = [PRODUCT_IDS.weekly, PRODUCT_IDS.monthly, PRODUCT_IDS.annual];
export const ALL_PRO_SKUS: ProductId[] = [...SUBSCRIPTION_SKUS, PRODUCT_IDS.lifetime];

export function skuForPlan(plan: PaywallPlanId): ProductId {
  return PRODUCT_IDS[plan];
}
