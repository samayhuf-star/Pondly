import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Button } from '../ui/Button';
import { useTheme } from '../ui/theme';
import { forecastGoal, reminderTimes, reminderCountFor, formatReminderTime } from '../logic/hydration';
import { useStore } from '../store';
import { fetchTodayHigh } from '../weather';
import { scheduleReminders } from '../reminders';
import { showRewardedForecastUnlock } from '../ads';
import { PRIVACY_URL, TERMS_URL } from '../config';

export function Forecast({
  pro,
  forecastUnlocked = false,
  onPro,
  onClose,
  onOpenPaywall,
  onForecastUnlocked,
}: {
  pro: boolean;
  forecastUnlocked?: boolean;
  onPro: () => void;
  onClose?: () => void;
  onOpenPaywall?: () => void;
  onForecastUnlocked?: () => void;
}) {
  const { colors } = useTheme();
  const { state, baseGoal, goalToday, setTodayGoal } = useStore();
  const [tempC, setTempC] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'denied' | 'error'>('loading');
  const [workout, setWorkout] = useState(0);
  const [rewardBusy, setRewardBusy] = useState(false);
  const canApply = pro || forecastUnlocked;

  const load = useCallback(() => {
    fetchTodayHigh().then((r) => {
      if (r.status === 'ok') { setTempC(r.tempC); setStatus('ok'); } else setStatus(r.status);
    });
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = forecastGoal({ baseMl: baseGoal, tempC, workoutMin: workout });
  const times = reminderTimes(state.profile.wakeHour, state.profile.sleepHour, Math.min(3, reminderCountFor(f.goalMl)));

  const apply = async () => {
    if (!canApply) {
      onOpenPaywall?.();
      return;
    }
    setTodayGoal(f.goalMl);
    if (state.remindersOn) await scheduleReminders(state.profile.wakeHour, state.profile.sleepHour, f.goalMl, state.log);
    Alert.alert('Goal updated', `Today's goal is ${f.goalMl.toLocaleString()} ml.`);
  };

  const watchAd = async () => {
    if (rewardBusy || canApply) return;
    setRewardBusy(true);
    try {
      const result = await showRewardedForecastUnlock();
      if (result === 'granted') {
        onForecastUnlocked?.();
        Alert.alert('Forecast unlocked', 'Thirst Forecast is yours for the next 24 hours.');
      } else if (result === 'blocked') {
        Alert.alert('Try again soon', 'Ads are pacing themselves. You can also unlock with Pondly Pro.');
      } else if (result === 'failed') {
        Alert.alert('Ad unavailable', 'Could not load a rewarded ad right now.');
      }
    } finally {
      setRewardBusy(false);
    }
  };

  const row = (label: string, v: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
      <Text style={{ color: colors.sub, fontWeight: '700', fontSize: 16 }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '800', fontSize: 16 }}>{v}</Text>
    </View>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 30, fontWeight: '800', color: colors.ink }}>Thirst Forecast</Text>
          {onClose ? <Button label="Done" kind="soft" size="md" onPress={onClose} /> : null}
        </View>
        <View style={{ backgroundColor: colors.banner, borderRadius: 24, padding: 20, gap: 6 }}>
          {status === 'loading' && <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 18 }}>Checking today&apos;s weather…</Text>}
          {status === 'ok' && (
            <>
              <Text style={{ fontWeight: '800', color: colors.bannerInk }}>TODAY&apos;S HIGH</Text>
              <Text style={{ fontSize: 44, fontWeight: '800', color: colors.ink }}>{tempC}°C</Text>
            </>
          )}
          {(status === 'denied' || status === 'error') && (
            <>
              <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 18 }}>{status === 'denied' ? 'Location is off' : "Couldn't get the weather"}</Text>
              <Text style={{ color: colors.bannerInk, fontWeight: '600' }}>{status === 'denied' ? 'Allow location while using the app to adapt your goal to the weather. You can also set a temperature below.' : 'Check your connection, or set a temperature below.'}</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                <Button label="Try again" kind="soft" size="md" onPress={() => { setStatus('loading'); load(); }} />
                {[25, 30, 35, 40].map((t) => (
                  <Button key={t} label={`${t}°C`} kind={tempC === t ? 'primary' : 'soft'} size="md" onPress={() => setTempC(t)} style={{ minWidth: 70 }} />
                ))}
              </View>
            </>
          )}
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 20 }}>
          {row('Your base goal', `${baseGoal.toLocaleString()} ml`)}
          {row('Heat', `+${f.heatMl} ml`)}
          {row('Workout', `+${f.workoutMl} ml`)}
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 8 }} />
          {row("Today's goal", `${f.goalMl.toLocaleString()} ml`)}
          <Text style={{ color: colors.sub, fontWeight: '700', marginTop: 12 }}>Workout minutes today</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            {[0, 20, 40, 60].map((m) => (
              <Button key={m} label={m === 0 ? 'None' : `${m} min`} kind={workout === m ? 'primary' : 'soft'} size="md" onPress={() => setWorkout(m)} style={{ minWidth: 76 }} />
            ))}
          </View>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 20, gap: 10 }}>
          <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 18 }}>When to sip</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 90 }}>
            {times.map((t, i) => (
              <View key={`${t.hour}-${t.minute}`} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View style={{ width: '100%', height: 30 + ((i * 17) % 50), borderRadius: 8, backgroundColor: colors.water }} />
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.sub }}>{formatReminderTime(t)}</Text>
              </View>
            ))}
          </View>
        </View>

        <Button
          label={canApply ? `Use ${f.goalMl.toLocaleString()} ml today` : 'Unlock with Pondly Pro'}
          onPress={apply}
          disabled={goalToday === f.goalMl && canApply}
        />
        {!canApply && (
          <>
            <Button
              label={rewardBusy ? 'Loading ad…' : 'Watch an ad to unlock for 24h'}
              kind="ghost"
              onPress={watchAd}
              disabled={rewardBusy}
            />
            <Text style={{ textAlign: 'center', color: colors.sub, fontWeight: '600' }}>The forecast is free to preview. Applying it to your goal is a Pro feature — or unlock once with a short ad.</Text>
            <Text style={{ textAlign: 'center', color: colors.sub, fontWeight: '600', fontSize: 13, lineHeight: 18 }}>
              Only the Annual plan includes a 7-day free trial; Weekly, Monthly and Lifetime have no free trial. Subscriptions renew automatically at the price shown until you cancel. See the{' '}
              <Text style={{ color: colors.blue, fontWeight: '800' }} onPress={() => Linking.openURL(TERMS_URL)}>Terms of Use</Text>
              {' '}and{' '}
              <Text style={{ color: colors.blue, fontWeight: '800' }} onPress={() => Linking.openURL(PRIVACY_URL)}>Privacy Policy</Text>.
            </Text>
          </>
        )}
        {forecastUnlocked && !pro && (
          <Text style={{ textAlign: 'center', color: colors.sub, fontWeight: '600' }}>Ad unlock active — Thirst Forecast is open for 24 hours.</Text>
        )}
      </ScrollView>
    </Screen>
  );
}
