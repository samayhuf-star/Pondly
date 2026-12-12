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

Formats: banner, interstitial, rewarded, native, app-open. Free users only. Caps (code defaults, overridable via Firebase Remote Config): fullscreen **1 / 3 min** and **3 / session**; none during onboarding; none right after paywall; no app-open on first launch.

### Live (real) IDs

| | iOS | Android |
|---|---|---|
| App | `ca-app-pub-1744216572388334~8007518222` | `ca-app-pub-1744216572388334~4130310402` |
| Banner | `…/3037941770` | `…/1504147066` |
| Interstitial | `…/5381354880` | `…/8755951122` |
| Rewarded | TEST (pending) | `…/4036483629` |
| Native | TEST (pending) | `…/7784156947` |
| App-open | TEST (pending) | `…/4561555244` |

App IDs are also set on the `react-native-google-mobile-ads` plugin in `app.json`.

### TEST — iOS rewarded / native / app-open

iOS rewarded, native, and app-open still use Google official demo units in `src/admobConfig.ts` (`TEST_AD_UNIT_IDS`) until real iOS unit IDs arrive. Drop them into `REAL_AD_UNIT_IDS.ios` (or via Remote Config keys `ads_unit_rewarded_ios`, `ads_unit_native_ios`, `ads_unit_app_open_ios`).

`__DEV__` always defaults to Google demo units so local builds never hit production inventory; Remote Config can still override. Release builds use the table above.

Remote Config also overrides: `ads_fullscreen_min_interval_ms`, `ads_fullscreen_max_per_session`, `ads_post_paywall_suppress_ms`.
