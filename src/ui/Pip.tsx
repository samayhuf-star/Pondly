import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { mix } from './pipShapes';

export type PipMood = 'happy' | 'sleepy' | 'thirsty' | 'thrilled';

interface Props {
  size?: number;
  /** Body color, so an unlocked skin can tint Pip without changing the axolotl. */
  body?: string;
  belly?: string;
  /** External-gill accent. */
  gill?: string;
  mood?: PipMood;
  /** Float, breathe and hop after sips. Off in lists. */
  live?: boolean;
  /** Bump this after a sip so Pip hops. */
  sipKey?: number;
  /** 0 resting, 1 at the top of a celebration jump. */
  lift?: number;
  /** Grey, for locked skins. */
  muted?: boolean;
  /** Worn gear ids, see logic/gear.ts. */
  gear?: string[];
}

const INK = '#2B1C26';
const MOUTH = '#7A2E48';

type Pt = [number, number];

function quad(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

function gillStalks(droop: boolean): { base: Pt; ctrl: Pt; tip: Pt }[] {
  const left: { base: Pt; ctrl: Pt; tip: Pt }[] = droop
    ? [
        { base: [66, 72], ctrl: [40, 58], tip: [26, 70] },
        { base: [58, 94], ctrl: [32, 92], tip: [18, 108] },
        { base: [64, 116], ctrl: [42, 124], tip: [34, 146] },
      ]
    : [
        { base: [66, 72], ctrl: [44, 44], tip: [22, 38] },
        { base: [58, 94], ctrl: [30, 86], tip: [10, 82] },
        { base: [64, 116], ctrl: [36, 122], tip: [20, 136] },
      ];
  const right = left.map(({ base, ctrl, tip }) => ({
    base: [240 - base[0], base[1]] as Pt,
    ctrl: [240 - ctrl[0], ctrl[1]] as Pt,
    tip: [240 - tip[0], tip[1]] as Pt,
  }));
  return [...left, ...right];
}

/** Pip, the pink axolotl. Hand-tuned SVG with four moods. */
export function Pip({
  size = 200,
  body = '#F6A8C1',
  belly = '#FFE8F0',
  gill = '#FF7AA2',
  mood = 'happy',
  live = false,
  sipKey = 0,
  lift = 0,
  muted = false,
  gear = [],
}: Props) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const animate = live && !reduceMotion;
  const [float] = useState(() => new Animated.Value(0));
  const [hop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!animate) {
      float.setValue(0.5);
      return;
    }
    const period = mood === 'sleepy' ? 4200 : mood === 'thrilled' ? 1400 : 2600;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, float, mood]);

  useEffect(() => {
    if (!animate) return;
    hop.setValue(0);
    Animated.sequence([
      Animated.timing(hop, { toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(hop, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  }, [sipKey, animate, hop]);

  const skin = muted ? '#CDD5DE' : body;
  const tummy = muted ? '#EEF2F6' : belly;
  const gillColor = muted ? '#B4C0CC' : gill;
  const outline = mix(skin, '#5A1F3A', 0.28);
  const feather = mix(gillColor, '#FFFFFF', 0.35);
  const droop = mood === 'thirsty' || mood === 'sleepy';

  const gills = useMemo(() => gillStalks(droop), [droop]);

  const amp = size * (mood === 'sleepy' ? 0.012 : 0.03);
  const translateY = Animated.add(
    float.interpolate({ inputRange: [0, 1], outputRange: [amp, -amp] }),
    hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.09] }),
  );
  const rotate = float.interpolate({ inputRange: [0, 1], outputRange: mood === 'sleepy' ? ['-1deg', '1deg'] : ['-3deg', '3deg'] });

  const label = muted ? 'Locked axolotl skin' : `Pip the axolotl, ${mood === 'thrilled' ? 'overjoyed' : mood}`;

  return (
    <View style={{ width: size, height: size * (220 / 240) }} accessible accessibilityLabel={label}>
      <Animated.View style={{ flex: 1, transform: [{ translateY }, { translateY: -lift * size * 0.18 }, { rotate }] }}>
        <Svg width="100%" height="100%" viewBox="0 0 240 220">
          {/* Tail */}
          <Path d="M146 176 C182 180 212 164 226 132 C234 156 220 192 180 202 C164 206 150 200 142 192 Z" fill={skin} stroke={outline} strokeWidth={2.5} strokeLinejoin="round" />
          <Path d="M160 190 C186 190 208 176 220 150" stroke={feather} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.8} />

          {/* Gills: feathery leaves with a darker rachis */}
          {gills.map((g, i) => {
            const dx = g.tip[0] - g.base[0];
            const dy = g.tip[1] - g.base[1];
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            const w = 13;
            const a: Pt = [g.ctrl[0] + nx * w, g.ctrl[1] + ny * w];
            const b: Pt = [g.ctrl[0] - nx * w, g.ctrl[1] - ny * w];
            const fringe = [0.35, 0.55, 0.75, 0.92].flatMap((t) => {
              const [x, y] = quad(g.base, g.ctrl, g.tip, t);
              const r = 5.5 * (1.15 - t * 0.5);
              return [[x + nx * r * 1.3, y + ny * r * 1.3, r], [x - nx * r * 1.3, y - ny * r * 1.3, r]] as [number, number, number][];
            });
            return (
              <G key={i}>
                {fringe.map(([x, y, r], k) => (
                  <Circle key={k} cx={x} cy={y} r={r} fill={feather} />
                ))}
                <Path d={`M${g.base[0]} ${g.base[1]} Q${a[0]} ${a[1]} ${g.tip[0]} ${g.tip[1]} Q${b[0]} ${b[1]} ${g.base[0]} ${g.base[1]} Z`} fill={gillColor} />
                <Path d={`M${g.base[0]} ${g.base[1]} Q${g.ctrl[0]} ${g.ctrl[1]} ${g.tip[0]} ${g.tip[1]}`} stroke={mix(gillColor, '#5A1F3A', 0.25)} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.6} />
              </G>
            );
          })}

          {/* Body */}
          <Ellipse cx={120} cy={160} rx={50} ry={40} fill={skin} stroke={outline} strokeWidth={2.5} />
          <Ellipse cx={120} cy={168} rx={33} ry={27} fill={tummy} />
          <Ellipse cx={80} cy={170} rx={10} ry={15} fill={skin} stroke={outline} strokeWidth={2} rotation={28} origin="80,170" />
          <Ellipse cx={160} cy={170} rx={10} ry={15} fill={skin} stroke={outline} strokeWidth={2} rotation={-28} origin="160,170" />
          <Ellipse cx={98} cy={196} rx={15} ry={8} fill={skin} stroke={outline} strokeWidth={2} />
          <Ellipse cx={142} cy={196} rx={15} ry={8} fill={skin} stroke={outline} strokeWidth={2} />

          {/* Head */}
          <Ellipse cx={120} cy={94} rx={72} ry={56} fill={skin} stroke={outline} strokeWidth={2.5} />
          <Ellipse cx={98} cy={58} rx={24} ry={9} fill="#FFFFFF" opacity={0.38} />
          <Circle cx={154} cy={62} r={3} fill={outline} opacity={0.3} />
          <Circle cx={164} cy={74} r={2.2} fill={outline} opacity={0.3} />
          <Circle cx={82} cy={54} r={2.2} fill={outline} opacity={0.3} />

          {/* Cheeks */}
          <Ellipse cx={74} cy={116} rx={13} ry={7.5} fill="#FF6F9C" opacity={mood === 'thirsty' ? 0.2 : 0.42} />
          <Ellipse cx={166} cy={116} rx={13} ry={7.5} fill="#FF6F9C" opacity={mood === 'thirsty' ? 0.2 : 0.42} />

          {/* Eyes */}
          {(mood === 'happy' || mood === 'thirsty') && (
            <>
              <Circle cx={92} cy={98} r={9.5} fill={INK} />
              <Circle cx={148} cy={98} r={9.5} fill={INK} />
              <Circle cx={95.5} cy={94} r={3.4} fill="#FFFFFF" />
              <Circle cx={151.5} cy={94} r={3.4} fill="#FFFFFF" />
              <Circle cx={89} cy={102} r={1.6} fill="#FFFFFF" />
              <Circle cx={145} cy={102} r={1.6} fill="#FFFFFF" />
            </>
          )}
          {mood === 'thrilled' && (
            <>
              <Path d="M81 102 Q92 86 103 102" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
              <Path d="M137 102 Q148 86 159 102" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
            </>
          )}
          {mood === 'sleepy' && (
            <>
              <Path d="M81 97 Q92 106 103 97" stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none" />
              <Path d="M137 97 Q148 106 159 97" stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none" />
            </>
          )}
          {mood === 'thirsty' && (
            <>
              <Path d="M80 82 L102 77" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
              <Path d="M160 82 L138 77" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
            </>
          )}

          {/* Mouth */}
          {mood === 'happy' && <Path d="M104 116 Q120 130 136 116" stroke={MOUTH} strokeWidth={4} strokeLinecap="round" fill="none" />}
          {mood === 'thrilled' && (
            <>
              <Path d="M102 113 Q120 142 138 113 Z" fill={MOUTH} />
              <Ellipse cx={120} cy={127} rx={8} ry={5} fill="#FF8FAA" />
            </>
          )}
          {mood === 'thirsty' && <Ellipse cx={120} cy={121} rx={6} ry={7} fill={MOUTH} />}
          {mood === 'sleepy' && <Path d="M111 119 Q120 123 129 119" stroke={MOUTH} strokeWidth={3.5} strokeLinecap="round" fill="none" />}

          {/* Gear */}
          {gear.includes('scarf') && (
            <G>
              <Path d="M78 140 Q120 160 162 140 L160 152 Q120 172 80 152 Z" fill="#E8505B" />
              <Path d="M142 152 L150 182 L136 182 L132 156 Z" fill="#C93C48" />
            </G>
          )}
          {gear.includes('shades') && mood !== 'sleepy' && (
            <G>
              <Path d="M74 90 h36 v10 a12 12 0 0 1 -12 12 h-12 a12 12 0 0 1 -12 -12 Z" fill={INK} />
              <Path d="M130 90 h36 v10 a12 12 0 0 1 -12 12 h-12 a12 12 0 0 1 -12 -12 Z" fill={INK} />
              <Path d="M110 93 h20" stroke={INK} strokeWidth={4} />
              <Path d="M80 94 l8 0" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" opacity={0.6} />
            </G>
          )}
          {gear.includes('sunhat') && (
            <G>
              <Ellipse cx={120} cy={48} rx={66} ry={11} fill="#F2C14E" stroke="#C99A2A" strokeWidth={2} />
              <Path d="M86 48 Q88 14 120 14 Q152 14 154 48 Z" fill="#F7D26B" stroke="#C99A2A" strokeWidth={2} />
              <Path d="M88 40 Q120 46 152 40" stroke="#F48FB1" strokeWidth={6} fill="none" />
            </G>
          )}
          {gear.includes('flowers') && (
            <G>
              {([[84, 46], [104, 38], [126, 36]] as Pt[]).map(([x, y], i) => (
                <G key={i}>
                  {[0, 72, 144, 216, 288].map((a) => (
                    <Circle key={a} cx={x + 6 * Math.cos((a * Math.PI) / 180)} cy={y + 6 * Math.sin((a * Math.PI) / 180)} r={4.5} fill={i === 1 ? '#FFFFFF' : '#FFD1E0'} />
                  ))}
                  <Circle cx={x} cy={y} r={3.5} fill="#FFC94D" />
                </G>
              ))}
            </G>
          )}
          {gear.includes('bow') && (
            <G>
              <Path d="M156 44 L140 32 L140 56 Z" fill="#FF5C8A" />
              <Path d="M156 44 L172 32 L172 56 Z" fill="#FF5C8A" />
              <Circle cx={156} cy={44} r={5} fill="#E23D6E" />
            </G>
          )}
          {gear.includes('crown') && !gear.includes('sunhat') && (
            <Path d="M96 44 L100 18 L112 32 L120 14 L128 32 L140 18 L144 44 Z" fill="#FFC94D" stroke="#C99A2A" strokeWidth={2} strokeLinejoin="round" />
          )}

          {/* Mood extras */}
          {mood === 'sleepy' && (
            <G opacity={0.55}>
              <Path d="M182 30 h14 l-14 14 h14" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Path d="M204 12 h9 l-9 9 h9" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </G>
          )}
          {mood === 'thirsty' && <Path d="M184 64 C190 74 194 80 194 85 A10 10 0 0 1 174 85 C174 80 178 74 184 64 Z" fill="#7FD3E8" stroke="#3BA9C4" strokeWidth={2} />}
          {mood === 'thrilled' && (
            <G fill="#FFC94D">
              <Path d="M30 22 L34 32 L44 36 L34 40 L30 50 L26 40 L16 36 L26 32 Z" />
              <Path d="M208 34 L211 41 L218 44 L211 47 L208 54 L205 47 L198 44 L205 41 Z" />
            </G>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Maps the hydration mood (logic/vitality) to one of Pip's four faces. */
export function pipMoodFor(mood: string, done: boolean): PipMood {
  if (done || mood === 'thrilled') return 'thrilled';
  if (mood === 'sleeping') return 'sleepy';
  if (mood === 'thirsty' || mood === 'parched') return 'thirsty';
  return 'happy';
}
