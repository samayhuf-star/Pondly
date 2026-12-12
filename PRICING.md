# Pricing (standard of 22 Nov 2026, replaces the 17 Nov weekly-only plan)

Plans, all behind a 7-day free trial:

| Plan | Price | Product id |
|---|---|---|
| Weekly | $2.99 | `pondly_pro_weekly` |
| Monthly | $5.99 | `pondly_pro_monthly` |
| Annual | $29.99 | `pondly_pro_annual` |
| Lifetime | $39.99 | `pondly_pro_lifetime` |

## Where each plan shows
- Paywall (after onboarding, Settings, locked Pip, streak milestones, Thirst Forecast): **annual** and **monthly** only. Close button is always available (dismissible).
- Lifetime: shown only in Settings, and only to people already paying on a recurring plan.
- Weekly remains a valid App Store product that grants Pro if purchased historically.

## Store setup (native StoreKit via expo-iap — no RevenueCat)

- App Store Connect: auto-renewing subscriptions (one subscription group) for weekly, monthly, annual with a 7-day free-trial introductory offer; lifetime as a non-consumable.
- Google Play (when Android ships): matching base plans and a 7-day free-trial offer.
- Entitlement is checked on launch with `getAvailablePurchases()` against the product ids above.
