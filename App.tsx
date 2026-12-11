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
import { ErrorBoundary } from './src/ui/ErrorBoundary';
import { initPurchases, isPro, onProChange } from './src/purchases';
import { initPush } from './src/push';
import { scheduleReminders } from './src/reminders';
import { useTheme } from './src/ui/theme';
import { Icon, type IconName } from './src/ui/Icon';
import { useFonts, Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';

type Tab = 'today' | 'history' | 'pips' | 'settings';
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'drop' },
  { id: 'history', label: 'History', icon: 'chart' },
  { id: 'pips', label: 'Pips', icon: 'pip' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

function Root() {
  const { colors, scheme } = useTheme();
  const [fontsLoaded] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  const { ready, state, goalToday } = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [forecastOpen, setForecastOpen] = useState(false);
  const [pro, setPro] = useState(false);
  const patterned = useRef(false);

  useEffect(() => {
    try { initPurchases(); } catch { /* purchases optional in this build */ }
    try { initPush(); } catch { /* push optional in this build */ }
    isPro().then(setPro).catch(() => setPro(false));
    return onProChange(setPro);
  }, []);

  useEffect(() => {
    if (!state.onboarded) {
      setForecastOpen(false);
      setTab('today');
      patterned.current = false;
    }
  }, [state.onboarded]);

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
        {tab === 'history' && <History />}
        {tab === 'pips' && <Pips />}
        {tab === 'settings' && (
          <Settings
            pro={pro}
            onPro={() => setPro(true)}
            onOpenForecast={() => setForecastOpen(true)}
          />
        )}
      </View>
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
        <Forecast pro={pro} onPro={() => setPro(true)} onClose={() => setForecastOpen(false)} />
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
