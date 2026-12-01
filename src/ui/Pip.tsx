import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

interface Props {
  size?: number;
  /** Body color, so an unlocked skin can tint Pip without changing the penguin. */
  body?: string;
  belly?: string;
  /** Breathing and a little float. Off in lists. */
  live?: boolean;
  /** Bump this after a sip so Pip hops. */
  sipKey?: number;
  /** 0 resting, 1 at the top of a celebration jump. */
  lift?: number;
}

/** Pip, the pond penguin. A small SVG so the Today screen stays light. */
export function Pip({ size = 200, body = '#1C4556', belly = '#F7FBFC', live = false, sipKey = 0, lift = 0 }: Props) {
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
    <View style={{ width: size, height: size }} accessible accessibilityLabel="Pip the penguin">
      <Animated.View style={{ width: size, height: size, transform: [{ translateY }, { translateY: -lift * size * 0.18 }] }}>
        <Svg width={size} height={size} viewBox="0 0 160 180">
          <Ellipse cx="52" cy="158" rx="18" ry="10" fill="#E8924A" />
          <Ellipse cx="108" cy="158" rx="18" ry="10" fill="#E8924A" />
          <Ellipse cx="36" cy="112" rx="16" ry="28" fill={body} rotation={-18} origin="36,112" />
          <Ellipse cx="124" cy="112" rx="16" ry="28" fill={body} rotation={18} origin="124,112" />
          <Ellipse cx="80" cy="108" rx="48" ry="56" fill={body} />
          <Ellipse cx="80" cy="118" rx="30" ry="40" fill={belly} />
          <Circle cx="80" cy="58" r="36" fill={body} />
          <Ellipse cx="80" cy="66" rx="22" ry="18" fill={belly} />
          <Circle cx="66" cy="54" r="5" fill="#102028" />
          <Circle cx="94" cy="54" r="5" fill="#102028" />
          <Circle cx="67.5" cy="52.5" r="1.6" fill="#FFFFFF" />
          <Circle cx="95.5" cy="52.5" r="1.6" fill="#FFFFFF" />
          <Path d="M74 66 L80 76 L86 66 Z" fill="#F4A261" />
          <Ellipse cx="58" cy="66" rx="6" ry="3.5" fill="#F6B6C2" opacity={0.85} />
          <Ellipse cx="102" cy="66" rx="6" ry="3.5" fill="#F6B6C2" opacity={0.85} />
        </Svg>
      </Animated.View>
    </View>
  );
}
