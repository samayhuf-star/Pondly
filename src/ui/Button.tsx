import React from 'react';
import { Pressable, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { useTheme } from './theme';

interface Props {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'ghost';
  /** Full width. Reserved for the bottom action of onboarding and the paywall. */
  block?: boolean;
  size?: 'lg' | 'md';
  icon?: IconName;
  style?: ViewStyle;
  disabled?: boolean;
}

export function Button({ label, onPress, kind = 'primary', block = false, size = 'lg', icon, style, disabled }: Props) {
  const { colors } = useTheme();
  const bg = kind === 'primary' ? colors.blue : kind === 'soft' ? colors.blueSoft : 'transparent';
  const fg = kind === 'primary' ? colors.onPrimary : colors.blue;
  const height = size === 'lg' ? 56 : 44;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress(); }}
      style={({ pressed }) => [
        {
          height,
          minWidth: 88,
          borderRadius: height / 2,
          backgroundColor: bg,
          alignSelf: block ? 'stretch' : 'center',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: size === 'lg' ? 28 : 18,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon ? <Icon name={icon} size={size === 'lg' ? 20 : 18} color={fg} /> : null}
        <Text numberOfLines={1} style={{ color: fg, fontWeight: '600', fontSize: size === 'lg' ? 17 : 15 }}>{label}</Text>
      </View>
    </Pressable>
  );
}
