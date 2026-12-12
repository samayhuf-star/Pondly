export const PRIVACY_URL = 'https://samayhuf-star.github.io/app-legal/pondly/privacy.html';
export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
export const SUPPORT_EMAIL = 'samayhuf@gmail.com';

// OneSignal app id (public). Prefer EXPO_PUBLIC_ONESIGNAL_APP_ID; fall back to the production EAS value.
export const ONESIGNAL_APP_ID =
  process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID
  || 'dbd4fd7c-d4ef-4bcb-83d1-9c54e70b4c8f';

// Home Screen widget. Keep this in step with the expo-widgets plugin in app.json: when the plugin is
// off, the native widget target is not in the build and calling the widget API closes the app.
export const WIDGETS_ENABLED = false;
