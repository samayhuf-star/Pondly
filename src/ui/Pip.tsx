import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Ellipse, Circle, Path, G } from 'react-native-svg';
import { PIPS, PipDef } from '../logic/hydration';
import { Mood, stageFor } from '../logic/vitality';
import { Companion } from '../logic/companion';
import { buildPip } from './pipShapes';
import { buildBuddy } from './buddyShapes';

interface Props {
  /** Penguin colourway (Pips collection). Used when no companion is given. */
  def?: PipDef;
  /** Personality animal from onboarding. When set, it is drawn instead of the colourway. */
  companion?: Companion;
  size?: number;
  /** Forces the happy goal-reached pose (kept for older call sites). */
  cheer?: boolean;
  /** 0..100. How grown and healthy the buddy is. Default shows a healthy one. */
  vitality?: number;
  mood?: Mood;
  /** Turn on breathing, blinking, sway, celebration and sip reactions. Off by default so lists stay cheap. */
  live?: boolean;
  /** Change this value (e.g. number of sips today) to make the buddy react to a sip. */
  sipKey?: number;
}

const VIEW = '-24 -24 248 248';

const SPARKLES = [
  { x: 0.1, y: 0.22, s: 0.06 },
  { x: 0.82, y: 0.14, s: 0.05 },
  { x: 0.88, y: 0.5, s: 0.045 },
  { x: 0.06, y: 0.55, s: 0.04 },
  { x: 0.48, y: 0.02, s: 0.05 },
];
const BUBBLES = [
  { x: 0.3, delay: 0, s: 0.07 },
  { x: 0.5, delay: 0.15, s: 0.05 },
  { x: 0.68, delay: 0.3, s: 0.06 },
];

function loopOf(value: Animated.Value, period: number, easing = Easing.inOut(Easing.sin)) {
  return Animated.loop(
    Animated.sequence([
      Animated.timing(value, { toValue: 1, duration: period / 2, easing, useNativeDriver: true }),
      Animated.timing(value, { toValue: 0, duration: period / 2, easing, useNativeDriver: true }),
    ]),
  );
}

export function Pip({ def, companion, size = 120, cheer = false, vitality = 60, mood = 'happy', live = false, sipKey = 0 }: Props) {
  const colourway = def ?? PIPS[0];
  const [blink, setBlink] = useState(false);
  const [sway, setSway] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const animate = live && !reduceMotion;
  const effective: Mood = cheer ? 'thrilled' : mood;
  const celebrating = effective === 'thrilled';
  const sad = effective === 'thirsty' || effective === 'parched';
  const asleep = effective === 'sleeping';
  const lively = !sad && !asleep && vitality >= 55; // healthy and happy: a bit more bounce in the idle

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  // Blink every few seconds (not while asleep) and flap the limbs.
  useEffect(() => {
    if (!animate) return;
    let off: ReturnType<typeof setTimeout> | undefined;
    const blinkTimer = setInterval(() => {
      if (asleep) return;
      setBlink(true);
      off = setTimeout(() => setBlink(false), 150);
    }, sad ? 4200 : 3300);
    let phase = 1;
    const swayTimer = setInterval(() => {
      phase = -phase;
      setSway(asleep ? 0 : phase);
    }, celebrating ? 450 : lively ? 620 : sad ? 1200 : 800);
    return () => { clearInterval(blinkTimer); clearInterval(swayTimer); if (off) clearTimeout(off); };
  }, [animate, asleep, sad, celebrating, lively]);

  // Breathing and floating. Slow and shallow when weak, sad or asleep, lively when strong.
  const [breathe] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!animate) { breathe.setValue(0); return; }
    const period = asleep ? 3600 : sad ? 3400 : vitality < 30 ? 3000 : celebrating ? 1300 : lively ? 1700 : 2000;
    const loop = loopOf(breathe, period);
    loop.start();
    return () => loop.stop();
  }, [animate, asleep, sad, celebrating, lively, vitality, breathe]);

  // Idle body wobble: a small side-to-side lean when healthy, a bigger one when celebrating.
  const [wobble] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    if (!animate || !(lively || celebrating)) { wobble.setValue(0.5); return; }
    const loop = loopOf(wobble, celebrating ? 900 : 2400);
    loop.start();
    return () => loop.stop();
  }, [animate, lively, celebrating, wobble]);

  // Celebration: a looping gentle bounce and sparkles that twinkle in and fade.
  const [bounce] = useState(() => new Animated.Value(0));
  const [sparkle] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!animate || !celebrating) { bounce.setValue(0); sparkle.setValue(0); return; }
    const hopLoop = loopOf(bounce, 900, Easing.inOut(Easing.quad));
    const twinkle = Animated.loop(Animated.timing(sparkle, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true }));
    hopLoop.start();
    twinkle.start();
    return () => { hopLoop.stop(); twinkle.stop(); };
  }, [animate, celebrating, bounce, sparkle]);

  // Sip reaction: a hop, a squash and stretch, and rising bubbles.
  const [hop] = useState(() => new Animated.Value(0));
  const [squash] = useState(() => new Animated.Value(0));
  const [bubbles] = useState(() => new Animated.Value(0));
  const firstKey = useRef(sipKey);
  useEffect(() => {
    if (!animate || sipKey === firstKey.current) { firstKey.current = sipKey; return; }
    firstKey.current = sipKey;
    hop.setValue(0);
    squash.setValue(0);
    bubbles.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(squash, { toValue: 1, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(squash, { toValue: -1, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.spring(squash, { toValue: 0, friction: 3, tension: 140, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.delay(90),
        Animated.timing(hop, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.spring(hop, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.timing(bubbles, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [sipKey, animate, hop, squash, bubbles]);

  const amp = asleep ? 1 : sad ? 1 : vitality < 30 ? 1.5 : lively ? 4 : 3;
  const slump = sad ? size * 0.03 : 0; // sits a little lower when behind
  const translateY = Animated.add(
    Animated.add(
      breathe.interpolate({ inputRange: [0, 1], outputRange: [amp + slump, -amp + slump] }),
      hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.1] }),
    ),
    bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.05] }),
  );
  const lean = celebrating ? 4 : 2;
  const rotate = wobble.interpolate({ inputRange: [0, 1], outputRange: [`-${lean}deg`, `${lean}deg`] });
  const scaleX = squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.92, 1, 1.12] });
  const scaleY = Animated.multiply(
    Animated.multiply(
      breathe.interpolate({ inputRange: [0, 1], outputRange: [sad ? 0.98 : 1, sad ? 0.995 : 1.025] }),
      hop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }),
    ),
    squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.1, 1, 0.88] }),
  );

  const look = { vitality, mood, cheer, blink: animate && blink, sway: animate ? sway : 0 };
  const { shapes, scale } = useMemo(
    () => (companion ? buildBuddy(companion, look) : buildPip(colourway, look)),
    [companion, colourway, vitality, mood, cheer, animate, blink, sway],
  );
  const tx = 100 - 100 * scale;
  const ty = 180 - 180 * scale;
  const stage = stageFor(vitality);
  const label = companion ? `${companion.name} the ${companion.species}` : `${colourway.name} the penguin`;

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={`${label}, ${stage.label.toLowerCase()}, ${effective}`}>
      <Animated.View style={{ width: size, height: size, transform: [{ translateY }, { rotate }, { scaleX }, { scaleY }] }}>
        <Svg width={size} height={size} viewBox={VIEW}>
          <G transform={`translate(${tx} ${ty}) scale(${scale})`}>
            {shapes.map((s, i) => {
              if (s.t === 'ellipse') return <Ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={s.fill} rotation={s.rotation} origin={`${s.cx}, ${s.cy}`} />;
              if (s.t === 'circle') return <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} />;
              return <Path key={i} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.sw} strokeLinecap="round" strokeLinejoin="round" />;
            })}
          </G>
        </Svg>
      </Animated.View>
      {animate && celebrating && SPARKLES.map((p, i) => {
        const start = (i / SPARKLES.length) * 0.8;
        const peak = start + 0.1;
        const end = start + 0.25;
        return (
          <Animated.View
            key={`s${i}`}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: size * p.x,
              top: size * p.y,
              width: size * p.s,
              height: size * p.s,
              borderRadius: size,
              backgroundColor: i % 2 ? '#FFC94A' : '#FFFFFF',
              borderWidth: i % 2 ? 0 : 2,
              borderColor: '#FFC94A',
              opacity: sparkle.interpolate({ inputRange: [0, start, peak, end, 1], outputRange: [0, 0, 1, 0, 0], extrapolate: 'clamp' }),
              transform: [{ scale: sparkle.interpolate({ inputRange: [0, start, peak, end, 1], outputRange: [0.4, 0.4, 1.2, 0.6, 0.6], extrapolate: 'clamp' }) }],
            }}
          />
        );
      })}
      {animate && BUBBLES.map((b, i) => (
        <Animated.View
          key={`b${i}`}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: size * b.x,
            top: size * 0.35,
            width: size * b.s,
            height: size * b.s,
            borderRadius: size,
            borderWidth: 2,
            borderColor: '#FFFFFF',
            backgroundColor: 'rgba(125,211,252,0.45)',
            opacity: bubbles.interpolate({ inputRange: [0, b.delay, b.delay + 0.2, 1], outputRange: [0, 0, 1, 0], extrapolate: 'clamp' }),
            transform: [{ translateY: bubbles.interpolate({ inputRange: [0, 1], outputRange: [0, -size * (0.35 + i * 0.05)] }) }],
          }}
        />
      ))}
    </View>
  );
}
