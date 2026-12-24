import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Activity, Log, Profile, LEGACY_SKIN_IDS, SKINS, baseGoalMl, currentStreak, dayKey, lifetimeMl, totalMl, unlockedSkins } from './logic/hydration';
import { DEFAULT_DRINK, type DrinkId, effectiveMl, isDrinkId } from './logic/drinks';
import { track } from './analytics';
import { Vitality, computeVitality } from './logic/vitality';
import { LevelInfo, levelFor, totalXp } from './logic/progress';
import { ChestResult, rollChest } from './logic/gear';
import { writeWaterMl } from './services/healthSync';
import { formatWidgetState, pushHydrationWidget } from './widgets/widgetBridge';

const KEY = 'pondly.state.v1';
const BACKUP_KEY = 'pondly.state.v1.unreadable';

export interface State {
  onboarded: boolean;
  profile: Profile;
  log: Log;
  goals: Record<string, number>; // per-day applied goals
  activePip: string;
  bestStreak: number;
  remindersOn: boolean;
  circleCode: string;
  circleToken: string;
  displayName: string;
  petName: string;
  /** Day keys whose daily chest has been opened. */
  chestsClaimed: string[];
  ownedGear: string[];
  equippedGear: string[];
  /** XP from chests, on top of XP derived from the water log. */
  bonusXp: number;
  /** Answers from the onboarding questions. */
  answers: Record<string, string>;
}

const initial: State = {
  onboarded: false,
  profile: { weightKg: 65, activity: 'moderate' as Activity, wakeHour: 7, sleepHour: 23 },
  log: {},
  goals: {},
  activePip: 'pip',
  bestStreak: 0,
  remindersOn: false,
  circleCode: '',
  circleToken: '',
  displayName: '',
  petName: 'Pip',
  chestsClaimed: [],
  ownedGear: [],
  equippedGear: [],
  bonusXp: 0,
  answers: {},
};

interface Ctx {
  ready: boolean;
  state: State;
  baseGoal: number;
  todayKey: string;
  goalToday: number;
  streak: number;
  vitality: Vitality;
  unlocked: string[];
  xp: number;
  level: LevelInfo;
  /** Goal reached today and the chest not opened yet. */
  chestReady: boolean;
  claimChest: () => ChestResult | null;
  update: (patch: Partial<State>) => void;
  addWater: (ml: number, drink?: DrinkId) => void;
  undoLast: () => void;
  setTodayGoal: (ml: number) => void;
  reset: () => void;
}


/** Old logs have no drink type: every entry without a valid one becomes water. */
export function migrateLog(rawLog: unknown): Log {
  if (!rawLog || typeof rawLog !== 'object') return {};
  const out: Log = {};
  for (const [k, v] of Object.entries(rawLog as Record<string, unknown>)) {
    if (!Array.isArray(v)) continue;
    out[k] = v.map((e) => ({ ...e, drink: isDrinkId(e?.drink) ? e.drink : DEFAULT_DRINK }));
  }
  return out;
}

function sanitizeState(raw: Partial<State>): State {
  const merged: State = { ...initial, ...raw };
  const profile = raw.profile && typeof raw.profile === 'object' ? { ...initial.profile, ...raw.profile } : initial.profile;
  if (typeof profile.weightKg !== 'number' || !Number.isFinite(profile.weightKg)) profile.weightKg = initial.profile.weightKg;
  if (profile.activity !== 'low' && profile.activity !== 'moderate' && profile.activity !== 'high') profile.activity = 'moderate';
  if (typeof profile.wakeHour !== 'number') profile.wakeHour = initial.profile.wakeHour;
  if (typeof profile.sleepHour !== 'number') profile.sleepHour = initial.profile.sleepHour;
  merged.profile = profile;
  merged.log = migrateLog(raw.log);
  merged.goals = raw.goals && typeof raw.goals === 'object' ? raw.goals : {};
  merged.chestsClaimed = Array.isArray(raw.chestsClaimed) ? raw.chestsClaimed : [];
  merged.ownedGear = Array.isArray(raw.ownedGear) ? raw.ownedGear : [];
  merged.equippedGear = Array.isArray(raw.equippedGear) ? raw.equippedGear : [];
  merged.answers = raw.answers && typeof raw.answers === 'object' ? raw.answers : {};
  merged.bonusXp = typeof raw.bonusXp === 'number' && Number.isFinite(raw.bonusXp) ? raw.bonusXp : 0;
  merged.bestStreak = typeof raw.bestStreak === 'number' && Number.isFinite(raw.bestStreak) ? raw.bestStreak : 0;
  const skinId = LEGACY_SKIN_IDS[merged.activePip] ?? merged.activePip;
  merged.activePip = SKINS.some((s) => s.id === skinId) ? skinId : 'pip';
  if (!merged.petName || merged.petName === 'Bruno') merged.petName = 'Pip';
  return merged;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  // Saving is only allowed once saved data was read successfully (or confirmed absent / safely backed up).
  const canSave = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [todayKey, setTodayKey] = useState(() => dayKey(new Date()));
  const todayRef = useRef(todayKey);
  useEffect(() => { todayRef.current = todayKey; }, [todayKey]);
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (cancelled) return;
        if (raw) {
          try {
            setState(sanitizeState(JSON.parse(raw) as Partial<State>));
          } catch {
            // Corrupt data: keep a copy of it before anything can overwrite it, then start fresh.
            await AsyncStorage.setItem(BACKUP_KEY, raw);
          }
        }
        canSave.current = true;
        setReady(true);
      } catch {
        // Storage could not be read. Do not save defaults over the real history; retry shortly.
        if (cancelled) return;
        setTimeout(() => !cancelled && setAttempt((n) => n + 1), 2000);
      }
    })();
    return () => { cancelled = true; };
  }, [attempt]);

  useEffect(() => {
    if (ready && canSave.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  // Roll the displayed day over at midnight and whenever the app returns to the foreground.
  useEffect(() => {
    const refresh = () => setTodayKey(dayKey(new Date()));
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      timer = setTimeout(() => { refresh(); arm(); }, next.getTime() - now.getTime());
    };
    arm();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') { refresh(); clearTimeout(timer); arm(); }
    });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []);

  const baseGoal = baseGoalMl(state.profile);
  const goalToday = state.goals[todayKey] ?? baseGoal;
  const todayDate = useMemo(() => new Date(`${todayKey}T12:00:00`), [todayKey]);
  const streak = currentStreak(state.log, state.goals, baseGoal, todayDate);
  const vitality = useMemo(() => computeVitality(state.log, state.goals, baseGoal, todayDate), [state.log, state.goals, baseGoal, todayDate]);
  const unlocked = useMemo(() => unlockedSkins(Math.max(state.bestStreak, streak), lifetimeMl(state.log)), [state.bestStreak, streak, state.log]);

  const xp = useMemo(() => totalXp(state.log, state.goals, baseGoal, state.bonusXp), [state.log, state.goals, baseGoal, state.bonusXp]);
  const level = useMemo(() => levelFor(xp), [xp]);
  const todayMl = totalMl(state.log[todayKey]);
  const chestReady = todayMl >= goalToday && !state.chestsClaimed.includes(todayKey);

  const update = useCallback((patch: Partial<State>) => setState((s) => ({ ...s, ...patch })), []);
  const addWater = useCallback((ml: number, drink: DrinkId = DEFAULT_DRINK) => {
    const now = new Date();
    // Health sync is optional; never let a missing native module abort the sip.
    void writeWaterMl({ ml: effectiveMl(ml, drink), start: now, end: now }).catch(() => {});
    void track('drink_logged', { drink, ml });
    setState((s) => {
      const k = todayRef.current;
      const entries = [...(s.log[k] ?? []), { t: now.getTime(), ml, drink }];
      const log = { ...s.log, [k]: entries };
      const st = currentStreak(log, s.goals, baseGoalMl(s.profile), new Date(`${k}T12:00:00`));
      return { ...s, log, bestStreak: Math.max(s.bestStreak, st) };
    });
  }, []);
  const undoLast = useCallback(() => {
    setState((s) => {
      const k = todayRef.current;
      const entries = (s.log[k] ?? []).slice(0, -1);
      return { ...s, log: { ...s.log, [k]: entries } };
    });
  }, []);
  const setTodayGoal = useCallback((ml: number) => setState((s) => ({ ...s, goals: { ...s.goals, [todayRef.current]: ml } })), []);
  const claimChest = useCallback((): ChestResult | null => {
    const k = todayRef.current;
    const st = stateRef.current;
    const ml = totalMl(st.log[k]);
    if (st.chestsClaimed.includes(k) || ml < (st.goals[k] ?? baseGoalMl(st.profile))) return null;
    const streakNow = currentStreak(st.log, st.goals, baseGoalMl(st.profile), new Date(`${k}T12:00:00`));
    const result = rollChest(streakNow, st.ownedGear);
    setState((s) => ({
      ...s,
      chestsClaimed: [...s.chestsClaimed, k],
      ownedGear: result.gearId && !s.ownedGear.includes(result.gearId) ? [...s.ownedGear, result.gearId] : s.ownedGear,
      equippedGear: result.gearId && s.equippedGear.length === 0 ? [result.gearId] : s.equippedGear,
      bonusXp: s.bonusXp + result.xp,
    }));
    return result;
  }, []);
  const reset = useCallback(() => {
    canSave.current = false;
    AsyncStorage.removeItem(KEY)
      .catch(() => {})
      .finally(() => {
        canSave.current = true;
        setState({ ...initial });
      });
  }, []);

  useEffect(() => {
    if (!ready) return;
    pushHydrationWidget(formatWidgetState(totalMl(state.log[todayKey]), goalToday, streak));
  }, [ready, state.log, todayKey, goalToday, streak]);

  const value: Ctx = { ready, state, baseGoal, todayKey, goalToday, streak, vitality, unlocked, xp, level, chestReady, claimChest, update, addWater, undoLast, setTodayGoal, reset };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}
