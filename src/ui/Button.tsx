import React from 'react';
import { Pressable, ViewStyle } from 'react-native';
import { Text } from './Text';
import * as Haptics from 'expo-haptics';
import { useTheme } from './theme';

export function Button({ label, onPress, kind = 'primary', style, disabled }: { label: string; onPress: () => void; kind?: 'primary' | 'soft' | 'ghost'; style?: ViewStyle; disabled?: boolean }) {
  const { colors } = useTheme();
  const bg = kind === 'primary' ? colors.blue : kind === 'soft' ? colors.blueSoft : 'transparent';
  const fg = kind === 'primary' ? colors.onPrimary : colors.blue;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress(); }}
      style={({ pressed }) => [{ minHeight: 52, borderRadius: 26, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}
    >
      <Text style={{ color: fg, fontWeight: '800', fontSize: 18 }}>{label}</Text>
    </Pressable>
  );
}
