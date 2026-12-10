import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

interface Props {
  size?: number;
  /** Body color, so an unlocked skin can tint Pip without changing the axolotl. */
  body?: string;
  belly?: string;
  /** Soft external-gill accent. */
  gill?: string;
  /** Breathing and a little float. Off in lists. */
  live?: boolean;
  /** Bump this after a sip so Pip hops. */
  sipKey?: number;
  /** 0 resting, 1 at the top of a celebration jump. */
  lift?: number;
}

/** Pip, the pond axolotl. A small SVG so the Today screen stays light. */
export function Pip({
  size = 200,
  body = '#F6A8C1',
  belly = '#FFE8F0',
  gill = '#FF7AA2',
  live = false,
  sipKey = 0,
  lift = 0,
}: Props) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const animate = live && !reduceMotion;
  const [float] = useState(() => new Animated.Value(0));
  const [hop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!animate) {
      float.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, float]);

  useEffect(() => {
    if (!animate) return;
    hop.setValue(0);
    Animated.sequence([
      Animated.timing(hop, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(hop, { toValue: 0, friction: 5, useNativeDriver: true }),
    ]).start();
  }, [sipKey, animate, hop]);

  const translateY = Animated.add(
    float.interpolate({ inputRange: [0, 1], outputRange: [5, -7] }),
    hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.08] }),
  );

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel="Pip the axolotl">
      <Animated.View style={{ width: size, height: size, transform: [{ translateY }, { translateY: -lift * size * 0.18 }] }}>
        <Svg width={size} height={size} viewBox="0 0 160 180">
          <Path d="M28 52 C8 40, 6 78, 24 86 C14 70, 18 52, 28 52 Z" fill={gill} />
          <Path d="M24 70 C4 66, 8 98, 26 102 C12 88, 14 74, 24 70 Z" fill={gill} opacity={0.9} />
          <Path d="M30 88 C12 92, 16 118, 34 116 C20 108, 20 94, 30 88 Z" fill={gill} opacity={0.85} />
          <Path d="M132 52 C152 40, 154 78, 136 86 C146 70, 142 52, 132 52 Z" fill={gill} />
          <Path d="M136 70 C156 66, 152 98, 134 102 C148 88, 146 74, 136 70 Z" fill={gill} opacity={0.9} />
          <Path d="M130 88 C148 92, 144 118, 126 116 C140 108, 140 94, 130 88 Z" fill={gill} opacity={0.85} />
          <Ellipse cx="56" cy="158" rx="16" ry="9" fill={body} />
          <Ellipse cx="104" cy="158" rx="16" ry="9" fill={body} />
          <Ellipse cx="38" cy="118" rx="14" ry="24" fill={body} rotation={-16} origin="38,118" />
          <Ellipse cx="122" cy="118" rx="14" ry="24" fill={body} rotation={16} origin="122,118" />
          <Ellipse cx="80" cy="112" rx="44" ry="50" fill={body} />
          <Ellipse cx="80" cy="120" rx="28" ry="34" fill={belly} />
          <Ellipse cx="80" cy="58" rx="38" ry="34" fill={body} />
          <Ellipse cx="80" cy="68" rx="22" ry="16" fill={belly} />
          <Circle cx="66" cy="54" r="5" fill="#2A1B24" />
          <Circle cx="94" cy="54" r="5" fill="#2A1B24" />
          <Circle cx="67.5" cy="52.5" r="1.6" fill="#FFFFFF" />
          <Circle cx="95.5" cy="52.5" r="1.6" fill="#FFFFFF" />
          <Path d="M70 72 Q80 82 90 72" stroke="#C45B7A" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Ellipse cx="58" cy="66" rx="7" ry="4" fill="#FFB7C8" opacity={0.9} />
          <Ellipse cx="102" cy="66" rx="7" ry="4" fill="#FFB7C8" opacity={0.9} />
          <Circle cx="76" cy="66" r="1.4" fill="#C45B7A" />
          <Circle cx="84" cy="66" r="1.4" fill="#C45B7A" />
        </Svg>
      </Animated.View>
    </View>
  );
}
