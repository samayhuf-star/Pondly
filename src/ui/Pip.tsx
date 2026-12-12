import React, { useEffect } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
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

export type PipMood = 'happy' | 'sleepy' | 'thirsty' | 'thrilled';

const SKIN_ART: Record<string, ImageSource> = {
  pip: require('../../assets/pips/pip.png'),
  minty: require('../../assets/pips/minty.png'),
  goldie: require('../../assets/pips/goldie.png'),
  lilac: require('../../assets/pips/lilac.png'),
  midnight: require('../../assets/pips/midnight.png'),
  cloud: require('../../assets/pips/cloud.png'),
};

const MOOD_ART: Record<PipMood, ImageSource> = {
  happy: require('../../assets/pips/happy.png'),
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
    const period = mood === 'sleepy' ? 4200 : mood === 'thrilled' ? 1600 : 2800;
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
    const amp = size * (mood === 'sleepy' ? 0.01 : 0.028);
    const y = (float.value * 2 - 1) * amp - hop.value * size * 0.1 - lift * size * 0.18;
    const rot = (float.value * 2 - 1) * (mood === 'sleepy' ? 1.2 : 3);
    return { transform: [{ translateY: y }, { rotate: `${rot}deg` }] };
  });

  // Mood art for the starter pink Pip; color skins keep their painted look.
  const source = skinId === 'pip' || !SKIN_ART[skinId]
    ? MOOD_ART[mood]
    : SKIN_ART[skinId];

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={muted ? 'Locked axolotl skin' : `Pip the axolotl, ${mood === 'thrilled' ? 'overjoyed' : mood}`}>
      <Animated.View style={[{ width: size, height: size }, style]}>
        <Image
          source={source}
          style={{ width: size, height: size, opacity: muted ? 0.45 : 1 }}
          contentFit="contain"
          transition={200}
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
