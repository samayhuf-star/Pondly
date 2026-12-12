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

### iOS — done

- File committed: `GoogleService-Info.plist` (project **`krosz-apps`**, bundle **`com.samay.pondly`**)
- `app.json`: `expo.ios.googleServicesFile` → `./GoogleService-Info.plist`
- Plugin: `./plugins/withReactNativeFirebaseApp` (wraps RNFirebase so Android is optional)

### Android — pending

Firebase app slot cap: **no** `google-services.json` yet for `com.samay.pondly`.

When available:

1. Add `google-services.json` at the repo root (force-add if ignored)
2. Set `expo.android.googleServicesFile` → `./google-services.json` in `app.json`

Until then, Android prebuild skips google-services Gradle wiring (no crash). Analytics still no-ops on Android without the file.

Events already logged when Analytics is available:

- `onboarding_start`
- `onboarding_complete`
- `paywall_shown` (param `placement`)
- `purchase_started` / `purchase_completed` (param `product_id`)
- `purchase_restored`

## OneSignal

App id already in `eas.json` production env and `src/config.ts` fallback:

`dbd4fd7c-d4ef-4bcb-83d1-9c54e70b4c8f`

Confirm that app exists in the OneSignal dashboard for Pondly, with iOS push credentials (APNs) uploaded. Local hydration reminders (2–3/day) use Expo Notifications; OneSignal handles permission + user tags (`reminders_on`, `wake_hour`, `sleep_hour`).

## RevenueCat

Removed. Do not set `EXPO_PUBLIC_RC_IOS_KEY` / RevenueCat offerings for Pondly anymore.

## AdMob (non-subscriber ads)

Publisher: **`pub-1744216572388334`**

Code + Expo config plugin are wired (`react-native-google-mobile-ads`, ATT via `expo-tracking-transparency`, UMP consent, SKAdNetwork list). Until real IDs exist, **Google official TEST / sample IDs** are used.

### Drop real IDs here

1. **`src/admobConfig.ts`**
   - Fill `REAL_ADMOB_APP_IDS.ios` / `.android` (`ca-app-pub-1744216572388334~…`)
   - Fill `REAL_AD_UNIT_IDS.ios|android.banner` and `.interstitial` (`ca-app-pub-1744216572388334/…`)
   - Set `USE_ADMOB_TEST_IDS = false`
2. **`app.json`** → plugin `react-native-google-mobile-ads`
   - Replace `iosAppId` / `androidAppId` with the same REAL app IDs (native crash if missing at build time)

Create in AdMob console for apps `com.samay.pondly` (iOS + Android): one **adaptive banner** and one **interstitial** unit per platform. UMP / Privacy & messaging should be configured for that AdMob account before shipping personalized ads in the EEA.
