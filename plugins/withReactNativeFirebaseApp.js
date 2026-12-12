/**
 * Wraps `@react-native-firebase/app` so Android prebuild does not require
 * `google-services.json` until that file exists.
 *
 * - iOS: always applies AppDelegate + GoogleService-Info.plist (needs
 *   `expo.ios.googleServicesFile`).
 * - Android: only applies google-services Gradle wiring when
 *   `expo.android.googleServicesFile` is set.
 */
const { createRunOncePlugin, withPlugins } = require('@expo/config-plugins');
const ios = require('@react-native-firebase/app/plugin/build/ios');
const android = require('@react-native-firebase/app/plugin/build/android');
const pak = require('@react-native-firebase/app/package.json');

function withReactNativeFirebaseApp(config, props) {
  const chain = [
    ios.withFirebaseAppDelegate,
    ios.withIosGoogleServicesFile,
    [ios.withIosDisableSPM, props],
  ];

  if (config.android?.googleServicesFile) {
    chain.push(
      android.withBuildscriptDependency,
      android.withApplyGoogleServicesPlugin,
      android.withCopyAndroidGoogleServices,
    );
  }

  return withPlugins(config, chain);
}

module.exports = createRunOncePlugin(
  withReactNativeFirebaseApp,
  `${pak.name}/ios-optional-android`,
  pak.version,
);
