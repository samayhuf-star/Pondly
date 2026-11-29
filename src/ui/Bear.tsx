import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import { Mood, scaleFor } from '../logic/vitality';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

/** Pondly's brown bear with a cream belly. Bobs, blinks and waves unless Reduce Motion is on. */
export function Bear({ size = 200, cheer = false, vitality = 100, mood = 'happy' }: { size?: number; cheer?: boolean; vitality?: number; mood?: Mood }) {
  const happy = cheer || mood === 'thrilled';
  const droopy = mood === 'thirsty' || mood === 'parched';
  const k = vitality >= 100 ? 1 : Math.min(1, scaleFor(vitality) / 1.0);
  const bob = useRef(new Animated.Value(0)).current;
  const [blink, setBlink] = useState(false);
  const [wave, setWave] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (still) { bob.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    let off: ReturnType<typeof setTimeout> | undefined;
    const blinkTimer = setInterval(() => { setBlink(true); off = setTimeout(() => setBlink(false), 140); }, 3600);
    const waveTimer = setInterval(() => setWave((w) => !w), happy ? 350 : 800);
    return () => { loop.stop(); clearInterval(blinkTimer); clearInterval(waveTimer); if (off) clearTimeout(off); };
  }, [still, happy, bob]);

  const h = Math.round(size * 1.12);
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const eyeRy = blink ? 1 : 7.5;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Pondly bear" style={{ width: size, height: h }}>
      <Animated.View style={{ opacity: droopy ? 0.8 : 1, transform: [{ translateY }, { scale: k }] }}>
        <Svg width={size} height={h} viewBox="0 0 200 224">
          <Ellipse cx={100} cy={152} rx={58} ry={56} fill="#8A5A3C" />
          <Ellipse cx={100} cy={160} rx={38} ry={38} fill="#F6E6CF" />
          <Ellipse cx={64} cy={204} rx={20} ry={11} fill="#7A4D31" />
          <Ellipse cx={136} cy={204} rx={20} ry={11} fill="#7A4D31" />
          <Ellipse cx={64} cy={206} rx={9} ry={5} fill="#F0C9A8" />
          <Ellipse cx={136} cy={206} rx={9} ry={5} fill="#F0C9A8" />
          <G rotation={12} origin="46, 150"><Ellipse cx={46} cy={150} rx={13} ry={28} fill="#7A4D31" /></G>
          <G rotation={happy && wave ? -40 : wave ? -28 : -18} origin="156, 146"><Ellipse cx={156} cy={146} rx={13} ry={28} fill="#7A4D31" /></G>
          <Circle cx={50} cy={42} r={20} fill="#8A5A3C" />
          <Circle cx={50} cy={42} r={11} fill="#F0C9A8" />
          <Circle cx={150} cy={42} r={20} fill="#8A5A3C" />
          <Circle cx={150} cy={42} r={11} fill="#F0C9A8" />
          <Ellipse cx={100} cy={86} rx={62} ry={54} fill="#8A5A3C" />
          <Ellipse cx={100} cy={104} rx={28} ry={21} fill="#F6E6CF" />
          <Ellipse cx={100} cy={94} rx={9} ry={6.5} fill="#3B2416" />
          <Path d={droopy ? "M91 114 Q100 106 109 114" : "M91 109 Q100 118 109 109"} stroke="#3B2416" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Circle cx={62} cy={100} r={8} fill="#F4A6A0" opacity={0.6} />
          <Circle cx={138} cy={100} r={8} fill="#F4A6A0" opacity={0.6} />
          <Ellipse cx={76} cy={80} rx={7.5} ry={eyeRy} fill="#2A1810" />
          <Ellipse cx={124} cy={80} rx={7.5} ry={eyeRy} fill="#2A1810" />
          {!blink && <Circle cx={73.5} cy={77} r={2.4} fill="#fff" />}
          {!blink && <Circle cx={121.5} cy={77} r={2.4} fill="#fff" />}
          <Path d="M176 20 C176 20 164 36 164 44 A12 12 0 0 0 188 44 C188 36 176 20 176 20Z" fill="#5BB8F5" />
        </Svg>
      </Animated.View>
    </View>
  );
}
