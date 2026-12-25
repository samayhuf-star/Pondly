# Pricing (standard of 22 Nov 2026, replaces the 17 Nov weekly-only plan)

Plans (StoreKit via expo-iap — no RevenueCat). Annual includes a 7-day free trial:

| Plan | Price | Product id | Notes |
|---|---|---|---|
| Weekly | $2.99 | `pondly_pro_weekly` | Auto-renewing |
| Monthly | $5.99 | `pondly_pro_monthly` | Auto-renewing |
| Annual | $29.99 | `pondly_pro_annual` | 7-day free trial · highlighted on paywall. **Not** `pondly_pro_yearly`. |
| Lifetime | $39.99 | `pondly_pro_lifetime` | Non-consumable · ASC id **6840389958** |

## Where each plan shows
- Paywall (end of onboarding, Settings, locked Pip, streak milestones, Thirst Forecast): **all four** plans. Close button is always available (dismissible).
- Weekly remains a valid App Store product that grants Pro.

## Store setup (native StoreKit via expo-iap — no RevenueCat)

- App Store Connect: auto-renewing subscriptions (one subscription group) for weekly, monthly, annual with a 7-day free-trial introductory offer on annual ONLY (never weekly, monthly or lifetime); lifetime as a non-consumable.
- Entitlement is checked on launch with `getAvailablePurchases()` against the product ids above.

- Unused duplicate: `pondly_pro_yearly` exists in App Store Connect (also $29.99/year with a 7-day free trial) but is **not** used by the app. The app sells annual as `pondly_pro_annual`.
- App Store Connect weekly localization (en-US) currently reads "Full Pondly Pro. 7 days free, then weekly." — incorrect; the 7-day free trial is on Annual only.
