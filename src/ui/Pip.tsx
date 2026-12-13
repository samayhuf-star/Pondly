import React, { useEffect } from 'react';
import { AccessibilityInfo, Image, View, type ImageSourcePropType } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';

export type PipMood = 'happy' | 'sleepy' | 'thirsty' | 'thrilled' | 'sad' | 'better' | 'okay' | 'content' | 'veryhappy';

/** Today's mood ladder, lowest to highest. Index = mood step. */
export const DAY_LADDER = ['sad', 'better', 'okay', 'content', 'happy', 'veryhappy', 'thrilled'] as const;
export type DayMood = (typeof DAY_LADDER)[number];

export const DAY_MOOD_LINE: Record<DayMood, string> = {
  sad: 'Pip is sad. Time for a sip',
  better: 'Pip feels a bit better',
  okay: 'Pip is okay',
  content: 'Pip is content',
  happy: 'Pip is happy and swimming',
  veryhappy: 'Pip is very happy',
  thrilled: 'Pond is full. Pip is celebrating',
};

/**
 * Mood for today from progress (ml / goal) and the number of drinks logged.
 * 0 ml is always sad; reaching the goal is always celebrating. Otherwise the
 * step is the drink count plus the progress band, capped at
 * "very happy", so every add moves Pip at least one step up and undo moves
 * it back.
 */
export function pipDayMood(ml: number, goalMl: number, drinks: number): DayMood {
  if (ml <= 0 || drinks <= 0) return 'sad';
  if (goalMl > 0 && ml >= goalMl) return 'thrilled';
  const ratio = goalMl > 0 ? ml / goalMl : 0;
  // drinks grows by 1 per add and the progress band never shrinks on an add,
  // so their sum strictly increases with every add (and decreases on undo).
  const band = Math.min(4, Math.floor(ratio * 5));
  return DAY_LADDER[Math.min(5, drinks + band)];
}

/** Per-mood look so neighbouring moods on the same artwork still read differently. */
const MOOD_LOOK: Partial<Record<PipMood, { scale: number; tilt: number; lift: number; opacity: number }>> = {
  sad: { scale: 0.9, tilt: -5, lift: 0.03, opacity: 0.92 },
  better: { scale: 0.93, tilt: -3, lift: 0.02, opacity: 0.96 },
  okay: { scale: 0.96, tilt: -1, lift: 0.01, opacity: 1 },
  content: { scale: 0.98, tilt: 1, lift: 0, opacity: 1 },
  happy: { scale: 1.0, tilt: 2, lift: -0.01, opacity: 1 },
  veryhappy: { scale: 1.04, tilt: 3, lift: -0.02, opacity: 1 },
  thrilled: { scale: 1.06, tilt: 0, lift: -0.03, opacity: 1 },
};

const SKIN_ART: Record<string, ImageSourcePropType> = {
  pip: require('../../assets/pips/pip.png'),
  minty: require('../../assets/pips/minty.png'),
  goldie: require('../../assets/pips/goldie.png'),
  lilac: require('../../assets/pips/lilac.png'),
  midnight: require('../../assets/pips/midnight.png'),
  cloud: require('../../assets/pips/cloud.png'),
};

const MOOD_ART: Record<PipMood, ImageSourcePropType> = {
  happy: require('../../assets/pips/happy.png'),
  sad: require('../../assets/pips/thirsty.png'),
  better: require('../../assets/pips/pip-better.png'),
  okay: require('../../assets/pips/pip-okay.png'),
  content: require('../../assets/pips/pip-content.png'),
  veryhappy: require('../../assets/pips/pip-veryhappy.png'),
  sleepy: require('../../assets/pips/thirsty.png'),
  thirsty: require('../../assets/pips/thirsty.png'),
  thrilled: require('../../assets/pips/celebrating.png'),
};

interface Props {
  size?: number;
  /** Active skin id from SKINS. */
  skinId?: string;
  /** Legacy tint hooks kept so older call sites still compile. */
  body?: string;
  belly?: string;
  gill?: string;
  mood?: PipMood;
  live?: boolean;
  sipKey?: number;
  lift?: number;
  muted?: boolean;
  gear?: string[];
  /** Today's mood step (drinks logged + progress band). Keeps Pip changing on every add once the mood tops out at "very happy". */
  step?: number;
}

/** Pip — illustration-grade axolotl assets with a soft float and sip hop. */
export function Pip({
  size = 200,
  skinId = 'pip',
  mood = 'happy',
  live = false,
  sipKey = 0,
  lift = 0,
  muted = false,
  step = 0,
}: Props) {
  const float = useSharedValue(0);
  const hop = useSharedValue(0);
  const reduce = useSharedValue(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduce.value = v ? 1 : 0; }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { reduce.value = v ? 1 : 0; });
    return () => sub.remove();
  }, [reduce]);

  useEffect(() => {
    if (!live) {
      cancelAnimation(float);
      float.value = 0;
      return;
    }
    const period = mood === 'sleepy' || mood === 'sad' ? 4200
      : mood === 'better' ? 3600
      : mood === 'okay' ? 3200
      : mood === 'thrilled' ? 1400
      : mood === 'veryhappy' ? 1900
      : mood === 'happy' ? 2400
      : 2800;
    float.value = withRepeat(
      withSequence(
        withTiming(1, { duration: period / 2, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: period / 2, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(float);
  }, [live, mood, float]);

  useEffect(() => {
    if (!live) return;
    hop.value = 0;
    hop.value = withSequence(
      withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 8, stiffness: 180 }),
    );
  }, [sipKey, live, hop]);

  const style = useAnimatedStyle(() => {
    if (reduce.value) return { transform: [{ translateY: -lift * size * 0.12 }] };
    const amp = size * (mood === 'sleepy' || mood === 'sad' ? 0.008 : mood === 'better' ? 0.014 : mood === 'veryhappy' || mood === 'thrilled' ? 0.04 : 0.028);
    const y = (float.value * 2 - 1) * amp - hop.value * size * 0.1 - lift * size * 0.18;
    const rot = (float.value * 2 - 1) * (mood === 'sleepy' ? 1.2 : 3);
    return { transform: [{ translateY: y }, { rotate: `${rot}deg` }] };
  });

  // Mood art for the starter pink Pip; color skins keep their painted look.
  const baseLook = MOOD_LOOK[mood];
  // Past the top of the ladder each further step nudges Pip a little bigger and livelier.
  const extra = mood === 'veryhappy' ? Math.max(0, Math.min(step, 12) - 5) : 0;
  const look = baseLook && extra > 0
    ? { ...baseLook, scale: baseLook.scale + extra * 0.015, tilt: baseLook.tilt + (extra % 2 === 1 ? 3 : -3), lift: baseLook.lift - extra * 0.004 }
    : baseLook;
  const source = skinId === 'pip' || !SKIN_ART[skinId]
    ? MOOD_ART[mood]
    : SKIN_ART[skinId];

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={muted ? 'Locked axolotl skin' : `Pip the axolotl, ${mood === 'thrilled' ? 'celebrating' : mood}`}>
      <Animated.View style={[{ width: size, height: size }, style]}>
        <Image
          source={source}
          style={{
            width: size,
            height: size,
            opacity: muted ? 0.45 : look?.opacity ?? 1,
            transform: look
              ? [{ translateY: look.lift * size }, { rotate: look.tilt + 'deg' }, { scale: look.scale }]
              : undefined,
          }}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

/** Maps the hydration mood (logic/vitality) to one of Pip's faces. */
export function pipMoodFor(mood: string, done: boolean): PipMood {
  if (done || mood === 'thrilled') return 'thrilled';
  if (mood === 'sleeping') return 'sleepy';
  if (mood === 'thirsty' || mood === 'parched') return 'thirsty';
  return 'happy';
}
