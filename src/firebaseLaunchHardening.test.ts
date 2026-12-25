import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../plugins/withReactNativeFirebaseApp') as {
  modifySwiftAppDelegate: (contents: string) => string;
  applyStaticFrameworkPodfile: (contents: string, opts?: { admobPresent?: boolean }) => string;
};

const SDK58_APP_DELEGATE = `internal import Expo
import React
import ReactAppDependencyProvider

@main
class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {
  var window: UIWindow?

  var reactNativeDelegate: ExpoReactNativeFactoryDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let delegate = ReactNativeDelegate()
    let factory = ExpoReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    // The window is created and React Native is started by \`SceneDelegate\` under the
    // scene-based life cycle (required by the iOS 27 SDK).
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
`;

const STOCK_INJECTED_APP_DELEGATE = SDK58_APP_DELEGATE.replace(
  '    return super.application(application, didFinishLaunchingWithOptions: launchOptions)',
  `// @generated begin @react-native-firebase/app-didFinishLaunchingWithOptions - expo prebuild (DO NOT MODIFY)
FirebaseApp.configure()
// @generated end @react-native-firebase/app-didFinishLaunchingWithOptions
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)`,
).replace('internal import Expo\n', 'internal import Expo\nimport FirebaseCore\n');

const SAMPLE_PODFILE = `require 'json'
podfile_properties = JSON.parse(File.read(File.join(__dir__, 'Podfile.properties.json'))) rescue {}

ENV['RCT_USE_PREBUILT_RNCORE'] ||= podfile_properties['ios.buildReactNativeFromSource'] == 'true' ? '0' : '1'
platform :ios, podfile_properties['ios.deploymentTarget'] || '16.4'

target 'Pondly' do
  use_expo_modules!
  use_frameworks! :linkage => podfile_properties['ios.useFrameworks'].to_sym if podfile_properties['ios.useFrameworks']
end
`;

describe('Firebase SDK 58 launch hardening', () => {
  it('injects a guarded FirebaseApp.configure(options:) into the Expo 58 AppDelegate', () => {
    const result = plugin.modifySwiftAppDelegate(SDK58_APP_DELEGATE);
    expect(result).toContain('import FirebaseCore');
    expect(result).toContain('GoogleService-Info');
    expect(result).toContain('FileManager.default.isReadableFile');
    expect(result).toContain('FirebaseOptions(contentsOfFile:');
    expect(result).toContain('FirebaseApp.configure(options: firebaseOptions)');
    expect(result).not.toMatch(/FirebaseApp\.configure\(\)/);
    expect(result.indexOf('FirebaseApp.configure(options:')).toBeLessThan(
      result.indexOf('return super.application(application, didFinishLaunchingWithOptions: launchOptions)'),
    );
    expect(result).toContain('\n    // Configure Firebase only when a readable GoogleService-Info.plist is bundled.\n');
    expect(result).not.toContain('\n        // Configure Firebase only when a readable GoogleService-Info.plist is bundled.\n');
  });

  it('replaces an unguarded stock FirebaseApp.configure() call', () => {
    const result = plugin.modifySwiftAppDelegate(STOCK_INJECTED_APP_DELEGATE);
    expect(result).toContain('FirebaseApp.configure(options: firebaseOptions)');
    expect(result).not.toMatch(/^[ \t]*FirebaseApp\.configure\(\)[ \t]*$/m);
    expect(result).not.toContain('@generated begin @react-native-firebase/app-didFinishLaunchingWithOptions');
  });

  it('is idempotent when the guarded configure block is already present', () => {
    const once = plugin.modifySwiftAppDelegate(SDK58_APP_DELEGATE);
    const twice = plugin.modifySwiftAppDelegate(once);
    expect(twice).toBe(once);
    expect(twice.match(/FirebaseApp\.configure\(options:/g)?.length).toBe(1);
  });

  it('sets static framework Podfile flags and USE_FRAMEWORKS for forceStaticLinking', () => {
    const result = plugin.applyStaticFrameworkPodfile(SAMPLE_PODFILE, { admobPresent: true });
    expect(result).toContain('$RNFirebaseAsStaticFramework = true');
    expect(result).toContain('$RNGoogleMobileAdsAsStaticFramework = true');
    expect(result).toContain("ENV['USE_FRAMEWORKS'] ||= podfile_properties['ios.useFrameworks']");
    const again = plugin.applyStaticFrameworkPodfile(result, { admobPresent: true });
    expect(again).toBe(result);
  });

  it('declares static frameworks and installed RNFB pods in app.json', () => {
    const app = JSON.parse(fs.readFileSync(path.join(__dirname, '../app.json'), 'utf8'));
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
    const buildProps = app.expo.plugins.find((entry: unknown) => Array.isArray(entry) && entry[0] === 'expo-build-properties');
    expect(buildProps[1].ios.useFrameworks).toBe('static');

    const installedPods: string[] = [];
    if (pkg.dependencies['@react-native-firebase/app']) installedPods.push('RNFBApp');
    if (pkg.dependencies['@react-native-firebase/analytics']) installedPods.push('RNFBAnalytics');
    if (pkg.dependencies['@react-native-firebase/crashlytics']) installedPods.push('RNFBCrashlytics');
    if (pkg.dependencies['@react-native-firebase/remote-config']) installedPods.push('RNFBRemoteConfig');

    expect(buildProps[1].ios.forceStaticLinking).toEqual(installedPods);
    expect(pkg.dependencies['@react-native-firebase/crashlytics']).toBeUndefined();
  });

  it('declares collected privacy data types that match tracking and Pondly SDKs', () => {
    const app = JSON.parse(fs.readFileSync(path.join(__dirname, '../app.json'), 'utf8'));
    const manifest = app.expo.ios.privacyManifests;
    expect(manifest.NSPrivacyTracking).toBe(true);
    const types = manifest.NSPrivacyCollectedDataTypes.map((row: { NSPrivacyCollectedDataType: string }) => row.NSPrivacyCollectedDataType);
    expect(types).toEqual(expect.arrayContaining([
      'NSPrivacyCollectedDataTypeDeviceID',
      'NSPrivacyCollectedDataTypeAdvertisingData',
      'NSPrivacyCollectedDataTypeProductInteraction',
      'NSPrivacyCollectedDataTypePurchaseHistory',
      'NSPrivacyCollectedDataTypeCrashData',
      'NSPrivacyCollectedDataTypeOtherUsageData',
      'NSPrivacyCollectedDataTypeCoarseLocation',
    ]));
    const deviceId = manifest.NSPrivacyCollectedDataTypes.find(
      (row: { NSPrivacyCollectedDataType: string }) => row.NSPrivacyCollectedDataType === 'NSPrivacyCollectedDataTypeDeviceID',
    );
    expect(deviceId.NSPrivacyCollectedDataTypeTracking).toBe(true);
  });
});
