import React from 'react';
import { View, ViewStyle } from 'react-native';
import { cardShadow, radius, useTheme } from './theme';

export function Card({ children, style, accessibilityLabel }: { children: React.ReactNode; style?: ViewStyle; accessibilityLabel?: string }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLabel={accessibilityLabel} style={[{ backgroundColor: colors.card, borderRadius: radius.card, padding: 16 }, cardShadow(colors), style]}>
      {children}
    </View>
  );
}
