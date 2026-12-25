import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { Text } from './src/ui/Text';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider, useStore } from './src/store';
import { Onboarding } from './src/screens/Onboarding';
import { Home } from './src/screens/Home';
import { History } from './src/screens/History';
import { Forecast } from './src/screens/Forecast';
import { Pips } from './src/screens/Pips';
import { Settings } from './src/screens/Settings';
import { Paywall, type PaywallPlacement } from './src/screens/Paywall';
import { ErrorBoundary } from './src/ui/ErrorBoundary';
import { hydrateProductCatalog, initPurchases, isPro, onProChange, prefetchProducts } from './src/purchases';
import { initPush } from './src/push';
import { initAnalytics } from './src/analytics';
import {
  hasForecastAdUnlock,
  initAds,
  markPaywallPrompt,
  onForecastUnlockChange,
  setAdsOnboarding,
} from './src/ads';
import { scheduleReminders } from './src/reminders';
import { consumeStreakPaywall } from './src/paywallTriggers';
import { AdBanner } from './src/ui/AdBanner';
import { useTheme } from './src/ui/theme';
import { Icon, type IconName } from './src/ui/Icon';
import { useFonts, Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { screenshotShot } from './src/screenshotMode';
import { ANDROID_NO_PAYWALL, hasAllFeatures as computeHasAllFeatures, showRemoveAds } from './src/androidFree';

type Tab = 'today' | 'history' | 'pips' | 'settings';
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'drop' },
  { id: 'history', label: 'History', icon: 'chart' },
  { id: 'pips', label: 'Pips', icon: 'pip' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

function initialTabFromShot(): Tab {
  const shot = screenshotShot();
  if (shot === 'history') return 'history';
  if (shot === 'pips') return 'pips';
  if (shot === 'settings') return 'settings';
  return 'today';
}

function Root() {
  const { colors, scheme } = useTheme();
  const [fontsLoaded] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  const { ready, state, goalToday, streak } = useStore();
  const [tab, setTab] = useState<Tab>(initialTabFromShot);
  const [forecastOpen, setForecastOpen] = useState(false);
  const [paywall, setPaywall] = useState<{ open: boolean; placement: PaywallPlacement }>(() => (
    screenshotShot() === 'paywall' && !ANDROID_NO_PAYWALL ? { open: true, placement: 'settings' } : { open: false, placement: 'other' }
  ));
  // pro = real store entitlement (App Store / Google Play). It drives ad gating: any Pro plan removes all ads.
  const [pro, setPro] = useState(false);
  // hasAllFeatures = feature gating. Always true on Android (free with ads); same as pro on iOS.
  const hasAllFeatures = computeHasAllFeatures(pro);
  const [forecastUnlocked, setForecastUnlocked] = useState(false);
  const patterned = useRef(false);
  const wasOnboarded = useRef<boolean | null>(null);
  const streakChecked = useRef(false);

  const openPaywall = (placement: PaywallPlacement) => {
    if (ANDROID_NO_PAYWALL) return; // Android: free with ads, never show a paywall.
    if (pro) return;
    markPaywallPrompt();
    setPaywall({ open: true, placement });
  };

  useEffect(() => {
    // Product catalog hydrate + StoreKit prefetch are fire-and-forget.
    // The paywall shows a loading/retry state until live prices arrive.
    void hydrateProductCatalog();
    try { initAnalytics(); } catch { /* optional */ }
    try { initPurchases(); } catch { /* purchases optional in this build */ }
    try { initPush(); } catch { /* push optional in this build */ }
    try { initAds(); } catch { /* ads optional until AdMob IDs / native build */ }
    void prefetchProducts();
    isPro().then(setPro).catch(() => setPro(false));
    const offPro = onProChange(setPro);
    const offUnlock = onForecastUnlockChange((until) => {
      setForecastUnlocked(until != null && until > Date.now());
    });
    setForecastUnlocked(hasForecastAdUnlock());
    return () => { offPro(); offUnlock(); };
  }, []);

  useEffect(() => {
    setAdsOnboarding(!state.onboarded);
    if (!state.onboarded) {
      setForecastOpen(false);
      setPaywall({ open: false, placement: 'other' });
      setTab('today');
      patterned.current = false;
      streakChecked.current = false;
    }
  }, [state.onboarded]);

  // Onboarding now ends on the paywall screen itself — no second prompt after finish.
  useEffect(() => {
    wasOnboarded.current = state.onboarded;
  }, [state.onboarded]);

  // Streak milestone paywall (once per milestone).
  useEffect(() => {
    if (ANDROID_NO_PAYWALL) return; // Android: no streak milestone paywall.
    if (!ready || !state.onboarded || pro || streakChecked.current) return;
    streakChecked.current = true;
    void consumeStreakPaywall(streak).then((m) => {
      if (m != null) openPaywall('streak_milestone');
    });
  }, [ready, state.onboarded, pro, streak]);

  useEffect(() => {
    if (!ready || !state.remindersOn || patterned.current) return;
    patterned.current = true;
    scheduleReminders(state.profile.wakeHour, state.profile.sleepHour, goalToday, state.log).catch(() => {});
  }, [ready, state.remindersOn, state.profile.wakeHour, state.profile.sleepHour, state.log, goalToday]);

  if (!ready || !fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.blue} accessibilityLabel="Loading Pondly" />
      </View>
    );
  }
  if (!state.onboarded) return <><StatusBar style={scheme === 'dark' ? 'light' : 'dark'} /><Onboarding /></>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {tab === 'today' && <Home />}
        {tab === 'history' && <History pro={pro} />}
        {tab === 'pips' && <Pips pro={hasAllFeatures} onLockedPress={() => openPaywall('locked_pip')} />}
        {tab === 'settings' && (
          <Settings
            pro={pro}
            featuresUnlocked={hasAllFeatures}
            onPro={() => { markPaywallPrompt(); setPro(true); }}
            onOpenForecast={() => setForecastOpen(true)}
            onOpenPaywall={() => openPaywall('settings')}
          />
        )}
      </View>
      {(tab === 'today' || tab === 'history') && showRemoveAds(pro) ? (
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 12, paddingBottom: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove ads with Pondly Pro"
            onPress={() => openPaywall('remove_ads')}
            hitSlop={8}
            style={{ paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: colors.blueSoft, justifyContent: 'center' }}
          >
            <Text style={{ fontFamily: 'Nunito_700Bold', fontSize: 12, color: colors.blue }}>Remove ads</Text>
          </Pressable>
        </View>
      ) : null}
      {(tab === 'today' || tab === 'history') && !pro ? <AdBanner pro={pro} /> : null}
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.card, borderTopWidth: 0.5, borderTopColor: colors.line, shadowColor: colors.shadow, shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: -4 }, elevation: 8 }}>
        <View style={{ flexDirection: 'row', paddingTop: 6 }} accessibilityRole="tablist">
          {TABS.map((t) => {
            const selected = tab === t.id;
            const tint = selected ? colors.blue : colors.sub;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected }}
                onPress={() => setTab(t.id)}
                style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 }}
              >
                <Icon name={t.icon} size={25} color={tint} strokeWidth={selected ? 2.4 : 1.9} />
                <Text style={{ fontFamily: selected ? 'Nunito_700Bold' : 'Nunito_600SemiBold', fontSize: 11, color: tint }}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
      <Modal visible={forecastOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setForecastOpen(false)}>
        <Forecast
          pro={hasAllFeatures}
          forecastUnlocked={forecastUnlocked}
          onPro={() => { markPaywallPrompt(); setPro(true); }}
          onClose={() => setForecastOpen(false)}
          onOpenPaywall={() => { setForecastOpen(false); openPaywall('forecast'); }}
          onForecastUnlocked={() => setForecastUnlocked(true)}
        />
      </Modal>
      <Modal
        visible={paywall.open && !ANDROID_NO_PAYWALL}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          markPaywallPrompt();
          setPaywall((p) => ({ ...p, open: false }));
        }}
      >
        <Paywall
          placement={paywall.placement}
          onClose={() => {
            markPaywallPrompt();
            setPaywall((p) => ({ ...p, open: false }));
          }}
          onPro={() => {
            markPaywallPrompt();
            setPro(true);
          }}
        />
      </Modal>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <StoreProvider>
          <Root />
        </StoreProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
