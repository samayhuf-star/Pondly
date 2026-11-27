// RevenueCat iOS public SDK key (appl_...). Set EXPO_PUBLIC_RC_IOS_KEY in the EAS production environment
// so the real key is inlined at build time and never checked into source.
export const REVENUECAT_IOS_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY ?? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
export const PRO_ENTITLEMENT = 'pro';
// Standard plans, shown by the RevenueCat paywall from offering `default` (packages $rc_weekly, $rc_monthly,
// $rc_annual, $rc_lifetime). 7-day free trial on the subscriptions. Product IDs must match App Store Connect.
export const PLANS = [
  { id: 'pondly_pro_weekly', package: '$rc_weekly', price: '$2.99 / week' },
  { id: 'pondly_pro_monthly', package: '$rc_monthly', price: '$5.99 / month' },
  { id: 'pondly_pro_annual', package: '$rc_annual', price: '$29.99 / year' },
  { id: 'pondly_pro_lifetime', package: '$rc_lifetime', price: '$39.99 once' },
] as const;
// OneSignal App ID (public). Set EXPO_PUBLIC_ONESIGNAL_APP_ID in the EAS environment.
export const ONESIGNAL_APP_ID = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID ?? '';
export const PRIVACY_URL = 'https://samayhuf-star.github.io/app-legal/pondly/privacy.html';
export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
export const SUPPORT_EMAIL = 'samayhuf@gmail.com';
export const revenueCatConfigured = REVENUECAT_IOS_KEY.startsWith('appl_');
