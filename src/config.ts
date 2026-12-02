// RevenueCat iOS public SDK key (appl_...). Set EXPO_PUBLIC_RC_IOS_KEY in the EAS production environment
// so the real key is inlined at build time and never checked into source.
export const REVENUECAT_IOS_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY ?? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
export const PRO_ENTITLEMENT = 'pro';
export const PRIVACY_URL = 'https://samayhuf-star.github.io/app-legal/pondly/privacy.html';
export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
export const SUPPORT_EMAIL = 'samayhuf@gmail.com';
export const revenueCatConfigured = REVENUECAT_IOS_KEY.startsWith('appl_');
// OneSignal app id (a public id, not a secret). Set EXPO_PUBLIC_ONESIGNAL_APP_ID in the EAS environment.
export const ONESIGNAL_APP_ID = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID ?? '';

// Home Screen widget. Keep this in step with the expo-widgets plugin in app.json: when the plugin is
// off, the native widget target is not in the build and calling the widget API closes the app.
export const WIDGETS_ENABLED = false;
