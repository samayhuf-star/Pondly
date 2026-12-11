import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Text } from './Text';
import { Pip } from './Pip';
import { useTheme } from './theme';

/** Joyful Pip jump and splash the moment today's water goal is crossed. */
export function Celebration({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const { colors } = useTheme();
  const [reduceMotion, setReduceMotion] = useState(false);
  const [jump] = useState(() => new Animated.Value(0));
  const [splash] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      jump.setValue(0);
      splash.setValue(1);
      const timer = setTimeout(onDone, 1600);
      return () => clearTimeout(timer);
    }
    jump.setValue(0);
    splash.setValue(0);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const anim = Animated.sequence([
      Animated.timing(jump, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(jump, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
        Animated.timing(splash, { toValue: 1, duration: 720, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    anim.start();
    const timer = setTimeout(onDone, 1700);
    return () => {
      anim.stop();
      clearTimeout(timer);
    };
  }, [visible, reduceMotion, onDone, jump, splash]);

  const lift = jump.interpolate({ inputRange: [0, 1], outputRange: [0, -72] });
  const splashScale = splash.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });
  const splashOpacity = splash.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.9, 0] });

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onDone} statusBarTranslucent>
      <Pressable accessibilityRole="button" accessibilityLabel="Daily water goal reached" onPress={onDone} style={{ flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 8 }}>
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: 28,
              width: 180,
              height: 36,
              borderRadius: 90,
              backgroundColor: colors.water,
              opacity: splashOpacity,
              transform: [{ scaleX: splashScale }],
            }}
          />
          <Animated.View style={{ transform: [{ translateY: reduceMotion ? 0 : lift }] }}>
            <Pip size={210} mood="thrilled" live />
          </Animated.View>
          <Text style={{ fontSize: 32, fontWeight: '800', color: '#F3FFFC', textAlign: 'center' }}>Goal reached</Text>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#D5F3E8', textAlign: 'center' }}>Pip the axolotl jumped in. The pond is full for today.</Text>
        </View>
      </Pressable>
    </Modal>
  );
}
