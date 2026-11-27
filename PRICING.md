# Pricing (standard plans, 27 Nov 2026; replaces the weekly-only note of 17 Nov)

RevenueCat entitlement `pro`, offering `default`, shown by the RevenueCat paywall (end of onboarding and Settings).

| Package | App Store product | Price | Trial |
|---|---|---|---|
| `$rc_weekly` | `pondly_pro_weekly` (auto-renew, 1 week) | $2.99 | 7 days free |
| `$rc_monthly` | `pondly_pro_monthly` (auto-renew, 1 month) | $5.99 | 7 days free |
| `$rc_annual` | `pondly_pro_annual` (auto-renew, 1 year) | $29.99 | 7 days free |
| `$rc_lifetime` | `pondly_pro_lifetime` (non-consumable) | $39.99 | none |

Keys come from the EAS environment (`EXPO_PUBLIC_RC_IOS_KEY`, `EXPO_PUBLIC_ONESIGNAL_APP_ID`), never from source.
Products and the offering are set up in App Store Connect and RevenueCat; the app reads whatever the offering holds.
