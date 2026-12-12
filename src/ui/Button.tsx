import React from 'react';
import { Pressable, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { fonts, useTheme } from './theme';

interface Props {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'ghost';
  block?: boolean;
  size?: 'lg' | 'md';
  icon?: IconName;
  style?: ViewStyle;
  disabled?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Bouncy pill button — full width only for onboarding/paywall bottoms. */
export function Button({ label, onPress, kind = 'primary', block = false, size = 'lg', icon, style, disabled }: Props) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const bg = kind === 'primary' ? colors.blue : kind === 'soft' ? colors.blueSoft : 'transparent';
  const fg = kind === 'primary' ? colors.onPrimary : colors.blue;
  const height = size === 'lg' ? 56 : 44;
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPressIn={() => {
        // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value
        scale.value = withSpring(0.94, { damping: 14, stiffness: 320 });
      }}
      onPressOut={() => {
        // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value
        scale.value = withSpring(1, { damping: 10, stiffness: 220 });
      }}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); onPress(); }}
      style={[
        anim,
        {
          height,
          minWidth: 88,
          borderRadius: height / 2,
          backgroundColor: bg,
          alignSelf: block ? 'stretch' : 'center',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: size === 'lg' ? 28 : 18,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon ? <Icon name={icon} size={size === 'lg' ? 20 : 18} color={fg} /> : null}
        <Text numberOfLines={1} style={{ color: fg, fontFamily: fonts.bold, fontSize: size === 'lg' ? 17 : 15 }}>{label}</Text>
      </View>
    </AnimatedPressable>
  );
}
