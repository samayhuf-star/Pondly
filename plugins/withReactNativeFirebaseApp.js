/**
 * Wraps `@react-native-firebase/app` so Android prebuild does not require
 * `google-services.json` until that file exists, and so Expo SDK 58 iOS
 * launch reliably configures Firebase.
 *
 * Expo SDK 58 starts React Native from SceneDelegate. Stock RNFB historically
 * skipped `FirebaseApp.configure()` when it could not find the old insertion
 * point. This plugin injects a guarded `FirebaseApp.configure(options:)` into
 * AppDelegate.swift and keeps dynamic framework linkage, which React Native Firebase 27 (SPM-only)
 * requires; static linkage fails `pod install`.
 *
 * Loads plugin internals by filesystem path because package "exports" block
 * deep requires like `@react-native-firebase/app/plugin/build/ios`.
 */
const { createRequire } = require('module');
const {
  createRunOncePlugin,
  withDangerousMod,
  withPlugins,
  withPodfile,
  IOSConfig,
} = require('@expo/config-plugins');
const fs = require('fs');

const requireFromApp = createRequire(require.resolve('@react-native-firebase/app/package.json'));
const pak = requireFromApp('./package.json');
const ios = requireFromApp('./plugin/build/ios');
const android = requireFromApp('./plugin/build/android');

const FIREBASE_IMPORT = 'import FirebaseCore';
const GUARDED_CONFIGURE_MARKER = 'FirebaseApp.configure(options:';
const STATIC_FIREBASE_FLAG = '$RNFirebaseAsStaticFramework = true';
const STATIC_ADMOB_FLAG = '$RNGoogleMobileAdsAsStaticFramework = true';
const USE_FRAMEWORKS_ENV = "ENV['USE_FRAMEWORKS'] ||= podfile_properties['ios.useFrameworks']";

const GUARDED_CONFIGURE_BLOCK = [
  '    // Configure Firebase only when a readable GoogleService-Info.plist is bundled.',
  '    if FirebaseApp.app() == nil,',
  '       let googleServicePath = Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist"),',
  '       FileManager.default.isReadableFile(atPath: googleServicePath),',
  '       let firebaseOptions = FirebaseOptions(contentsOfFile: googleServicePath) {',
  '      FirebaseApp.configure(options: firebaseOptions)',
  '    }',
].join('\n');

function addFirebaseImport(contents) {
  if (/^[ \t]*import\s+FirebaseCore[ \t]*$/m.test(contents)) {
    return contents;
  }
  const expoImport = /^[ \t]*(?:internal\s+)?import\s+Expo[ \t]*$/m.exec(contents);
  if (expoImport && expoImport.index !== undefined) {
    const insertionPoint = expoImport.index + expoImport[0].length;
    return `${contents.slice(0, insertionPoint)}\n${FIREBASE_IMPORT}${contents.slice(insertionPoint)}`;
  }
  const firstImport = /^[ \t]*import\b[^\r\n]*$/m.exec(contents);
  if (firstImport && firstImport.index !== undefined) {
    return `${contents.slice(0, firstImport.index)}${FIREBASE_IMPORT}\n${contents.slice(firstImport.index)}`;
  }
  return `${FIREBASE_IMPORT}\n${contents}`;
}

function stripUnguardedFirebaseConfigure(contents) {
  return contents
    .replace(
      /\n?[ \t]*\/\/ @generated begin @react-native-firebase\/app-didFinishLaunchingWithOptions[\s\S]*?\/\/ @generated end @react-native-firebase\/app-didFinishLaunchingWithOptions[ \t]*\n?/g,
      '\n',
    )
    .replace(/^[ \t]*FirebaseApp\.configure\(\)[ \t]*\r?\n/gm, '')
    .replace(/^[ \t]*\[FIRApp configure\];[ \t]*\r?\n/gm, '');
}

/**
 * Inject a guarded FirebaseApp.configure(options:) into a Swift AppDelegate.
 * Safe to run more than once.
 */
function modifySwiftAppDelegate(contents) {
  let next = addFirebaseImport(contents);
  next = stripUnguardedFirebaseConfigure(next);

  if (next.includes(GUARDED_CONFIGURE_MARKER)) {
    return next;
  }

  const launchReturn =
    /^[ \t]*return\s+super\.application\(\s*application\s*,\s*didFinishLaunchingWithOptions:\s*launchOptions\s*\)/m;
  if (!launchReturn.test(next)) {
    throw new Error(
      'Unable to find the Expo SDK 58 AppDelegate launch return to inject guarded FirebaseApp.configure(options:).',
    );
  }

  return next.replace(launchReturn, `${GUARDED_CONFIGURE_BLOCK}\n    return super.application(application, didFinishLaunchingWithOptions: launchOptions)`);
}

function applyStaticFrameworkPodfile(contents, { admobPresent = true } = {}) {
  let next = contents;

  if (!next.includes(USE_FRAMEWORKS_ENV)) {
    const anchor = "ENV['RCT_USE_PREBUILT_RNCORE']";
    const idx = next.indexOf(anchor);
    const line = `${USE_FRAMEWORKS_ENV} if podfile_properties['ios.useFrameworks']\n`;
    if (idx >= 0) {
      next = `${next.slice(0, idx)}${line}${next.slice(idx)}`;
    } else {
      next = `${line}${next}`;
    }
  }

  const flags = [STATIC_FIREBASE_FLAG];
  if (admobPresent) flags.push(STATIC_ADMOB_FLAG);

  for (const flag of flags) {
    if (!next.includes(flag)) {
      next = `${flag}\n${next}`;
    }
  }

  return next;
}

function withGuardedFirebaseAppDelegate(config) {
  return withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const fileInfo = IOSConfig.Paths.getAppDelegate(cfg.modRequest.projectRoot);
      if (fileInfo.language !== 'swift') {
        throw new Error(`Pondly Firebase launch hardening expects a Swift AppDelegate, got ${fileInfo.language}.`);
      }
      const current = await fs.promises.readFile(fileInfo.path, 'utf8');
      await fs.promises.writeFile(fileInfo.path, modifySwiftAppDelegate(current));
      return cfg;
    },
  ]);
}

function withStaticFrameworkPodfile(config) {
  const admobPresent = Boolean(
    config.plugins?.some((plugin) => {
      const name = Array.isArray(plugin) ? plugin[0] : plugin;
      return name === 'react-native-google-mobile-ads';
    }),
  );

  return withPodfile(config, (cfg) => {
    cfg.modResults.contents = applyStaticFrameworkPodfile(cfg.modResults.contents, { admobPresent });
    return cfg;
  });
}

function withReactNativeFirebaseApp(config, props) {
  const chain = [
    ios.withIosGoogleServicesFile,
    [ios.withIosDisableSPM, props],
    withGuardedFirebaseAppDelegate,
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

const plugin = createRunOncePlugin(
  withReactNativeFirebaseApp,
  `${pak.name}/ios-optional-android`,
  pak.version,
);

plugin.modifySwiftAppDelegate = modifySwiftAppDelegate;
plugin.applyStaticFrameworkPodfile = applyStaticFrameworkPodfile;
plugin.GUARDED_CONFIGURE_BLOCK = GUARDED_CONFIGURE_BLOCK;

module.exports = plugin;
