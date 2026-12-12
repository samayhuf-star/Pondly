import {
  hasProEntitlement,
  nextStreakMilestone,
  planStateFromPurchases,
  STREAK_PAYWALL_MILESTONES,
} from './entitlement';
import { PRODUCT_IDS, skuForPlan } from './products';
import { dailyReminderCount } from './logic/hydration';

describe('entitlement', () => {
  const now = Date.parse('2026-12-12T12:00:00Z');

  it('grants Pro for an active annual subscription', () => {
    expect(
      hasProEntitlement(
        [{ productId: PRODUCT_IDS.annual, purchaseState: 'purchased', expirationDateIOS: now + 86_400_000 }],
        now,
      ),
    ).toBe(true);
  });

  it('denies Pro when the subscription is expired', () => {
    expect(
      hasProEntitlement(
        [{ productId: PRODUCT_IDS.monthly, purchaseState: 'purchased', expirationDateIOS: now - 1_000 }],
        now,
      ),
    ).toBe(false);
  });

  it('grants Pro for lifetime with no expiry', () => {
    expect(hasProEntitlement([{ productId: PRODUCT_IDS.lifetime, purchaseState: 'purchased' }], now)).toBe(true);
  });

  it('ignores unknown product ids', () => {
    expect(hasProEntitlement([{ productId: 'something_else', purchaseState: 'purchased' }], now)).toBe(false);
  });

  it('summarizes lifetime vs recurring plan state', () => {
    expect(
      planStateFromPurchases(
        [{ productId: PRODUCT_IDS.annual, purchaseState: 'purchased', expirationDateIOS: now + 1_000_000 }],
        now,
      ),
    ).toEqual({
      pro: true,
      payingRecurring: true,
      lifetime: false,
      productId: PRODUCT_IDS.annual,
    });

    expect(
      planStateFromPurchases([{ productId: PRODUCT_IDS.lifetime, purchaseState: 'purchased' }], now),
    ).toEqual({
      pro: true,
      payingRecurring: false,
      lifetime: true,
      productId: PRODUCT_IDS.lifetime,
    });
  });
});

describe('paywall products', () => {
  it('maps annual and monthly plans to App Store product ids', () => {
    expect(skuForPlan('annual')).toBe('pondly_pro_annual');
    expect(skuForPlan('monthly')).toBe('pondly_pro_monthly');
  });
});

describe('streak paywall milestones', () => {
  it('returns the next unshown milestone', () => {
    expect(nextStreakMilestone(3, [])).toBe(3);
    expect(nextStreakMilestone(7, [3])).toBe(7);
    expect(nextStreakMilestone(10, [3, 7])).toBe(null);
    expect(nextStreakMilestone(30, [3, 7, 14])).toBe(30);
    expect(STREAK_PAYWALL_MILESTONES).toEqual([3, 7, 14, 30]);
  });
});

describe('daily reminder count', () => {
  it('schedules 2 or 3 reminders depending on awake hours', () => {
    expect(dailyReminderCount(7, 23)).toBe(3);
    expect(dailyReminderCount(9, 17)).toBe(2);
  });
});
