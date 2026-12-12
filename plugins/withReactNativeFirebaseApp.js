/**
 * Wraps `@react-native-firebase/app` so Android prebuild does not require
 * `google-services.json` until that file exists.
 *
 * Loads plugin internals by filesystem path because package "exports" block
 * deep requires like `@react-native-firebase/app/plugin/build/ios`.
 */
const path = require('path');
const { createRequire } = require('module');
const { createRunOncePlugin, withPlugins } = require('@expo/config-plugins');

const requireFromApp = createRequire(require.resolve('@react-native-firebase/app/package.json'));
const pak = requireFromApp('./package.json');
const ios = requireFromApp('./plugin/build/ios');
const android = requireFromApp('./plugin/build/android');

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

// Silence unused path import when bundlers tree-shake.
void path;
