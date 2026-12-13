import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from './theme';

/** Soft blush-to-lagoon gradient behind every screen. */
export function Backdrop() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="pondly-bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bgTop} />
            <Stop offset="1" stopColor={colors.bgBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#pondly-bg)" />
      </Svg>
    </View>
  );
}

export function Screen({ children, edges = ['top'], style }: { children: React.ReactNode; edges?: Edge[]; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Backdrop />
      <SafeAreaView edges={edges} style={[{ flex: 1 }, style]}>{children}</SafeAreaView>
    </View>
  );
}
