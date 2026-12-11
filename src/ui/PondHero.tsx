import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from './theme';

function wavePath(width: number, amp: number, wavelength: number, depth: number): string {
  let d = `M0 ${amp}`;
  for (let x = 0; x < width; x += wavelength) {
    d += ` Q${x + wavelength / 4} ${amp * 2} ${x + wavelength / 2} ${amp} T${x + wavelength} ${amp}`;
  }
  return `${d} L${width} ${depth} L0 ${depth} Z`;
}

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** The Today hero: a rounded pond whose animated water rises with progress (0..1). Pip swims inside. */
export function PondHero({ progress, width, height, children }: { progress: number; width: number; height: number; children?: React.ReactNode }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const clamped = Math.min(1, Math.max(0, progress));
  const [level] = useState(() => new Animated.Value(0.2));
  const [drift] = useState(() => new Animated.Value(0));
  const [driftBack] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(level, { toValue: 0.2 + clamped * 0.68, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [clamped, level]);

  useEffect(() => {
    if (reduceMotion) return;
    const front = Animated.loop(Animated.timing(drift, { toValue: 1, duration: 5200, easing: Easing.linear, useNativeDriver: true }));
    const back = Animated.loop(Animated.timing(driftBack, { toValue: 1, duration: 8400, easing: Easing.linear, useNativeDriver: true }));
    front.start();
    back.start();
    return () => { front.stop(); back.stop(); };
  }, [reduceMotion, drift, driftBack]);

  const wavelength = width / 2;
  const front = useMemo(() => wavePath(width * 2, 9, wavelength, height + 40), [width, height, wavelength]);
  const back = useMemo(() => wavePath(width * 2, 12, wavelength * 1.3, height + 40), [width, height, wavelength]);
  const waterHeight = level.interpolate({ inputRange: [0, 1], outputRange: [0, height] });
  const frontX = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -wavelength] });
  const backX = driftBack.interpolate({ inputRange: [0, 1], outputRange: [-wavelength * 1.3, 0] });

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Pond ${Math.round(clamped * 100)} percent full`}
      style={{ width, height, borderRadius: 32, overflow: 'hidden', backgroundColor: colors.sky }}
    >
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="pond-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.card} stopOpacity={0.9} />
            <Stop offset="1" stopColor={colors.sky} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#pond-sky)" />
        <Circle cx={width * 0.84} cy={height * 0.14} r={26} fill={colors.pinkSoft} />
        <Circle cx={width * 0.12} cy={height * 0.22} r={10} fill={colors.blueSoft} />
      </Svg>

      <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: waterHeight }}>
        <Animated.View style={{ position: 'absolute', top: -18, left: 0, width: width * 2, height: height + 40, transform: [{ translateX: backX }] }}>
          <Svg width={width * 2} height={height + 40}>
            <Path d={back} fill={colors.water} opacity={0.45} />
          </Svg>
        </Animated.View>
        <Animated.View style={{ position: 'absolute', top: -10, left: 0, width: width * 2, height: height + 40, transform: [{ translateX: frontX }] }}>
          <Svg width={width * 2} height={height + 40}>
            <Defs>
              <LinearGradient id="pond-water" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.water} />
                <Stop offset="1" stopColor={colors.waterDeep} />
              </LinearGradient>
            </Defs>
            <Path d={front} fill="url(#pond-water)" opacity={0.92} />
          </Svg>
        </Animated.View>
        <Svg width={width} height={height} style={{ position: 'absolute', top: 18 }}>
          <Circle cx={width * 0.2} cy={40} r={5} fill="#FFFFFF" opacity={0.5} />
          <Circle cx={width * 0.26} cy={64} r={3} fill="#FFFFFF" opacity={0.45} />
          <Circle cx={width * 0.78} cy={52} r={4} fill="#FFFFFF" opacity={0.4} />
        </Svg>
      </Animated.View>

      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}
