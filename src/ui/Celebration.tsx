import React, { useEffect } from 'react';
import { Modal, Pressable, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Pip } from './Pip';
import { Text } from './Text';
import { fonts, useTheme } from './theme';

const BITS = [
  { x: 0.12, color: '#FF8FB4', delay: 0, size: 10 },
  { x: 0.22, color: '#FFD56A', delay: 40, size: 8 },
  { x: 0.34, color: '#5AD0DC', delay: 80, size: 12 },
  { x: 0.48, color: '#8ED8C8', delay: 20, size: 9 },
  { x: 0.58, color: '#C7A6FF', delay: 60, size: 11 },
  { x: 0.7, color: '#FF8FB4', delay: 100, size: 8 },
  { x: 0.8, color: '#FFD56A', delay: 30, size: 10 },
  { x: 0.9, color: '#5AD0DC', delay: 70, size: 9 },
  { x: 0.18, color: '#C7A6FF', delay: 110, size: 7 },
  { x: 0.64, color: '#FF8FB4', delay: 50, size: 8 },
  { x: 0.4, color: '#FFD56A', delay: 90, size: 10 },
  { x: 0.76, color: '#8ED8C8', delay: 15, size: 9 },
];

function ConfettiBit({ x, color, delay, size, height }: { x: number; color: string; delay: number; size: number; height: number }) {
  const y = useSharedValue(-20);
  const rot = useSharedValue(0);
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 120 }));
    y.value = withDelay(delay, withTiming(height * 0.7, { duration: 1400, easing: Easing.in(Easing.quad) }));
    rot.value = withDelay(delay, withTiming(360, { duration: 1400 }));
  }, [delay, height, opacity, rot, y]);
  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    left: `${x * 100}%`,
    top: y.value,
    width: size,
    height: size * 1.4,
    borderRadius: 3,
    backgroundColor: color,
    opacity: opacity.value,
    transform: [{ rotate: `${rot.value}deg` }],
  }));
  return <Animated.View pointerEvents="none" style={style} />;
}

export function Celebration({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(0.6);
  useEffect(() => {
    if (!visible) return;
    scale.value = 0.6;
    scale.value = withSequence(withSpring(1.08, { damping: 8 }), withSpring(1, { damping: 12 }));
  }, [visible, scale]);
  const card = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDone}>
      <Pressable accessibilityLabel="Dismiss celebration" onPress={onDone} style={{ flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center' }}>
        {BITS.map((b, i) => (
          <ConfettiBit key={i} {...b} height={height} />
        ))}
        <Animated.View style={[{ width: Math.min(320, width - 48), backgroundColor: colors.card, borderRadius: 32, padding: 28, alignItems: 'center', gap: 12 }, card]}>
          <Pip size={180} mood="thrilled" live />
          <Text style={{ fontSize: 28, fontFamily: fonts.extra, color: colors.ink, textAlign: 'center' }}>Pond is full!</Text>
          <Text style={{ fontSize: 16, fontFamily: fonts.medium, color: colors.sub, textAlign: 'center' }}>You hit today’s goal. Pip is thrilled.</Text>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
