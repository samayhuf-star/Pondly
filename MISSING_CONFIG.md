# Config Samay must supply (Pondly build 17)

Native StoreKit / OneSignal / Firebase are wired in code. These files and console steps are still required before a production EAS build:

## App Store Connect products (already named in code)

| Plan | Price | Product ID |
|---|---|---|
| Annual (paywall, 7-day trial) | $29.99 / year | `pondly_pro_annual` |
| Monthly (paywall, 7-day trial) | $5.99 / month | `pondly_pro_monthly` |
| Weekly (entitlement only) | $2.99 / week | `pondly_pro_weekly` |
| Lifetime (Settings upsell) | $39.99 | `pondly_pro_lifetime` |

Create them in one subscription group (lifetime as a non-consumable). Attach a **7-day free trial** introductory offer to annual and monthly.

## Firebase Analytics

Code expects React Native Firebase (`@react-native-firebase/app` + `@react-native-firebase/analytics`).

Add these files at the repo root (do not invent keys — download from Firebase Console):

1. `GoogleService-Info.plist` — iOS app for bundle id `com.samay.pondly`
2. `google-services.json` — Android app for package `com.samay.pondly`

Then set in `app.json`:

```json
"ios": { "googleServicesFile": "./GoogleService-Info.plist" },
"android": { "googleServicesFile": "./google-services.json" }
```

Suggested Firebase project: create or reuse a **Pondly** / **krosz** Firebase project with Analytics enabled for that iOS (and Android) app.

Events already logged when Analytics is available:

- `onboarding_start`
- `onboarding_complete`
- `paywall_shown` (param `placement`)
- `purchase_started` / `purchase_completed` (param `product_id`)
- `purchase_restored`

Until the plist/json files exist, analytics silently no-ops.

## OneSignal

App id already in `eas.json` production env and `src/config.ts` fallback:

`dbd4fd7c-d4ef-4bcb-83d1-9c54e70b4c8f`

Confirm that app exists in the OneSignal dashboard for Pondly, with iOS push credentials (APNs) uploaded. Local hydration reminders (2–3/day) use Expo Notifications; OneSignal handles permission + user tags (`reminders_on`, `wake_hour`, `sleep_hour`).

## RevenueCat

Removed. Do not set `EXPO_PUBLIC_RC_IOS_KEY` / RevenueCat offerings for Pondly anymore.
