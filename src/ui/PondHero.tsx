import React, { useEffect, useMemo } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Text } from './Text';
import { fonts, useTheme } from './theme';

function smoothWave(width: number, amp: number, wavelength: number, depth: number): string {
  let d = `M0 ${amp}`;
  for (let x = 0; x < width + wavelength; x += wavelength) {
    d += ` C${x + wavelength * 0.25} ${amp * 2} ${x + wavelength * 0.75} 0 ${x + wavelength} ${amp}`;
  }
  return `${d} L${width + wavelength} ${depth} L0 ${depth} Z`;
}

/** Rounded pond whose water fills with progress. Soft ripple via Reanimated. */
export function PondHero({ progress, width, height, children, badge }: { progress: number; width: number; height: number; children?: React.ReactNode; badge?: string }) {
  const { colors } = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));
  const level = useSharedValue(0.22);
  const drift = useSharedValue(0);
  const reduce = useSharedValue(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduce.value = v ? 1 : 0; }).catch(() => {});
  }, [reduce]);

  useEffect(() => {
    level.value = withTiming(0.22 + clamped * 0.66, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [clamped, level]);

  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(drift);
  }, [drift]);

  const wavelength = width / 2;
  const front = useMemo(() => smoothWave(width * 2, 9, wavelength, height + 40), [width, height, wavelength]);
  const back = useMemo(() => smoothWave(width * 2, 12, wavelength * 1.25, height + 40), [width, height, wavelength]);

  const waterStyle = useAnimatedStyle(() => ({ height: level.value * height }));
  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: reduce.value ? 0 : -drift.value * wavelength }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: reduce.value ? 0 : drift.value * wavelength * 0.7 - wavelength * 0.4 }],
  }));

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
            <Stop offset="0" stopColor={colors.card} stopOpacity={0.95} />
            <Stop offset="1" stopColor={colors.sky} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#pond-sky)" />
        <Circle cx={width * 0.82} cy={height * 0.14} r={28} fill={colors.pinkSoft} />
        <Circle cx={width * 0.14} cy={height * 0.2} r={12} fill={colors.blueSoft} />
      </Svg>

      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0 }, waterStyle]}>
        <Animated.View style={[{ position: 'absolute', top: -18, left: 0, width: width * 2, height: height + 40 }, backStyle]}>
          <Svg width={width * 2} height={height + 40}>
            <Path d={back} fill={colors.water} opacity={0.4} />
          </Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', top: -10, left: 0, width: width * 2, height: height + 40 }, frontStyle]}>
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
        <Svg width={width} height={height} style={{ position: 'absolute', top: 16 }} pointerEvents="none">
          <Circle cx={width * 0.22} cy={36} r={5} fill="#FFFFFF" opacity={0.5} />
          <Circle cx={width * 0.3} cy={58} r={3} fill="#FFFFFF" opacity={0.4} />
          <Circle cx={width * 0.78} cy={48} r={4} fill="#FFFFFF" opacity={0.4} />
          <Path d={`M${width * 0.08} ${height} C${width * 0.02} ${height - 40} ${width * 0.12} ${height - 52} ${width * 0.07} ${height - 86}`} stroke="#2F9E8F" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.7} />
          <Path d={`M${width * 0.9} ${height} C${width * 0.96} ${height - 34} ${width * 0.86} ${height - 50} ${width * 0.92} ${height - 76}`} stroke="#2F9E8F" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.7} />
          <Path d={`M0 ${height} Q${width * 0.25} ${height - 22} ${width * 0.5} ${height - 12} T${width} ${height - 16} L${width} ${height} Z`} fill="#F3D9B8" opacity={0.85} />
        </Svg>
      </Animated.View>

      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
      {badge && (
        <View style={{ position: 'absolute', top: 14, left: 14, backgroundColor: colors.blue, borderRadius: 999, paddingHorizontal: 12, height: 30, justifyContent: 'center' }}>
          <Text style={{ fontSize: 14, fontFamily: fonts.bold, color: colors.onPrimary }}>{badge}</Text>
        </View>
      )}
    </View>
  );
}
