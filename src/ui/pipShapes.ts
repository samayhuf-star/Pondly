import { PipDef as SkinDef, clamp } from '../logic/hydration';
import { Mood, scaleFor } from '../logic/vitality';

export type Shape =
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; rotation?: number }
  | { t: 'circle'; cx: number; cy: number; r: number; fill: string }
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number };

export interface Look {
  vitality: number; // 0..100
  mood: Mood;
  cheer?: boolean;
  blink?: boolean;
  /** -1..1 gill sway phase. */
  sway?: number;
  /** Gear ids worn, see logic/gear.ts. */
  gear?: string[];
}

const INK = '#2A1B24';
const GREY = '#C9B8BE';
const SMILE = '#C45B7A';

function hex(n: string): [number, number, number] {
  const v = parseInt(n.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
export function mix(a: string, b: string, t: number): string {
  const x = hex(a);
  const y = hex(b);
  const k = clamp(t, 0, 1);
  return `#${x.map((p, i) => Math.round(p + (y[i] - p) * k).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Everything drawn for Pip the axolotl, in paint order, plus the body scale. Pure, so it can be tested.
 * Low vitality: small, pale, droopy. High vitality: big, plump, rosy cheeks and sparkles.
 * `def.body` is the skin, `def.belly` the tummy, `def.gill` the external-gill accent.
 */
export function buildPip(def: SkinDef, look: Look): { shapes: Shape[]; scale: number } {
  const v = clamp(look.vitality, 0, 100);
  const mood: Mood = look.cheer ? 'thrilled' : look.mood;
  const faded = clamp((50 - v) / 50, 0, 1) * 0.5;
  const skin = mix(def.body, GREY, faded);
  const skinDark = mix(skin, '#000000', 0.12);
  const tummy = mix(def.belly, '#FFF5F8', faded);
  const gill = mix(def.gill, GREY, faded * 0.6);
  const plump = clamp(v / 100, 0, 1);
  const rx = 68 + plump * 10;
  const asleep = mood === 'sleeping';
  const gear = look.gear ?? [];
  const wiggle = (look.sway ?? 0) * 2.5;
  const shapes: Shape[] = [];

  // External gills
  shapes.push({ t: 'path', d: `M40 ${48 + wiggle} C18 36, 14 78, 36 86 C24 70, 28 50, 40 ${48 + wiggle} Z`, fill: gill });
  shapes.push({ t: 'path', d: `M36 ${68 + wiggle} C14 64, 16 100, 38 104 C22 90, 24 74, 36 ${68 + wiggle} Z`, fill: gill });
  shapes.push({ t: 'path', d: `M42 ${90 + wiggle} C22 94, 24 120, 44 118 C30 110, 30 96, 42 ${90 + wiggle} Z`, fill: gill });
  shapes.push({ t: 'path', d: `M160 ${48 - wiggle} C182 36, 186 78, 164 86 C176 70, 172 50, 160 ${48 - wiggle} Z`, fill: gill });
  shapes.push({ t: 'path', d: `M164 ${68 - wiggle} C186 64, 184 100, 162 104 C178 90, 176 74, 164 ${68 - wiggle} Z`, fill: gill });
  shapes.push({ t: 'path', d: `M158 ${90 - wiggle} C178 94, 176 120, 156 118 C170 110, 170 96, 158 ${90 - wiggle} Z`, fill: gill });

  // Feet, body, arms, tummy
  shapes.push({ t: 'ellipse', cx: 70, cy: 188, rx: 18, ry: 9, fill: skinDark });
  shapes.push({ t: 'ellipse', cx: 130, cy: 188, rx: 18, ry: 9, fill: skinDark });
  shapes.push({ t: 'ellipse', cx: 100, cy: 142, rx, ry: 54, fill: skin });
  shapes.push({ t: 'ellipse', cx: 100, cy: 150, rx: rx - 22, ry: 36, fill: tummy });
  const armLift = mood === 'thrilled' ? -18 : 0;
  shapes.push({ t: 'ellipse', cx: 40 - wiggle, cy: 144 + armLift, rx: 14, ry: 28, fill: skinDark, rotation: mood === 'thrilled' ? -28 : 10 });
  shapes.push({ t: 'ellipse', cx: 160 + wiggle, cy: 144 + armLift, rx: 14, ry: 28, fill: skinDark, rotation: mood === 'thrilled' ? 28 : -10 });

  // Head
  shapes.push({ t: 'ellipse', cx: 100, cy: 78, rx: 52, ry: 46, fill: skin });
  shapes.push({ t: 'ellipse', cx: 100, cy: 92, rx: 24, ry: 16, fill: tummy });

  // Cheeks
  if (v >= 50 && !asleep) {
    const blush = mix('#FFFFFF', def.gill, v >= 80 ? 0.75 : 0.45);
    shapes.push({ t: 'ellipse', cx: 68, cy: 94, rx: 9, ry: 6, fill: blush });
    shapes.push({ t: 'ellipse', cx: 132, cy: 94, rx: 9, ry: 6, fill: blush });
  }

  // Eyes
  const tired = v < 30 && !asleep && mood !== 'thrilled';
  const lids = tired || mood === 'parched';
  const eye = (cx: number) => {
    if (look.blink && !lids) {
      shapes.push({ t: 'path', d: `M${cx - 7} 72 h14`, stroke: INK, sw: 3.5 });
      return;
    }
    shapes.push({ t: 'circle', cx, cy: 72, r: 7.5, fill: INK });
    shapes.push({ t: 'circle', cx: cx + 2.3, cy: 69.5, r: 2.5, fill: '#FFFFFF' });
    if (lids) shapes.push({ t: 'path', d: `M${cx - 9} 72 a9 9 0 0 1 18 0 Z`, fill: skin });
  };
  const arc = (cx: number, up: boolean) =>
    shapes.push({ t: 'path', d: up ? `M${cx - 9} 76 Q${cx} 62 ${cx + 9} 76` : `M${cx - 9} 70 Q${cx} 80 ${cx + 9} 70`, stroke: INK, sw: 4 });
  if (asleep) { arc(78, false); arc(122, false); }
  else if (mood === 'thrilled') { arc(78, true); arc(122, true); }
  else { eye(78); eye(122); }

  // Smile / mouth
  shapes.push({ t: 'circle', cx: 94, cy: 90, r: 1.4, fill: SMILE });
  shapes.push({ t: 'circle', cx: 106, cy: 90, r: 1.4, fill: SMILE });
  if (mood === 'thrilled') {
    shapes.push({ t: 'path', d: 'M88 100 Q100 118 112 100 Z', fill: '#B5483F' });
  } else if (mood === 'parched' || tired) {
    shapes.push({ t: 'path', d: 'M92 106 Q100 100 108 106', stroke: SMILE, sw: 3 });
  } else {
    shapes.push({ t: 'path', d: 'M90 100 Q100 110 110 100', stroke: SMILE, sw: 3 });
  }

  if (mood === 'thirsty' || mood === 'parched') {
    const big = mood === 'parched';
    shapes.push({ t: 'path', d: big ? 'M156 58 q-10 15 0 22 q10 -7 0 -22 Z' : 'M156 64 q-8 12 0 18 q8 -6 0 -18 Z', fill: '#7DD3FC' });
  }
  if (asleep) {
    shapes.push({ t: 'path', d: 'M152 30 h16 l-16 16 h16', stroke: '#5B7C99', sw: 4 });
    shapes.push({ t: 'path', d: 'M172 10 h11 l-11 11 h11', stroke: '#5B7C99', sw: 3 });
  }

  // Gear
  if (gear.includes('sunhat')) {
    shapes.push({ t: 'ellipse', cx: 100, cy: 44, rx: 56, ry: 9, fill: '#F2C14E' });
    shapes.push({ t: 'path', d: 'M72 44 Q72 16 100 16 Q128 16 128 44 Z', fill: '#F7D06B' });
    shapes.push({ t: 'path', d: 'M72 40 h56', stroke: '#E4572E', sw: 4 });
  }
  if (gear.includes('flowers')) {
    const flower = (x: number, c: string) => {
      shapes.push({ t: 'circle', cx: x, cy: 40, r: 7, fill: c });
      shapes.push({ t: 'circle', cx: x, cy: 40, r: 3, fill: '#FFE08A' });
    };
    flower(72, '#FF8FA3'); flower(100, '#FFB86B'); flower(128, '#C7A6FF');
  }
  if (gear.includes('shades')) {
    shapes.push({ t: 'path', d: 'M62 64 h32 v12 q0 8 -16 8 q-16 0 -16 -8 Z', fill: '#17202A' });
    shapes.push({ t: 'path', d: 'M106 64 h32 v12 q0 8 -16 8 q-16 0 -16 -8 Z', fill: '#17202A' });
    shapes.push({ t: 'path', d: 'M94 68 h12', stroke: '#17202A', sw: 3 });
  }
  if (gear.includes('scarf')) {
    shapes.push({ t: 'ellipse', cx: 100, cy: 124, rx: 50, ry: 10, fill: '#E4572E' });
    shapes.push({ t: 'path', d: 'M120 126 h16 v28 q0 6 -8 6 q-8 0 -8 -6 Z', fill: '#E4572E' });
  }
  if (gear.includes('bow')) {
    shapes.push({ t: 'path', d: 'M100 126 L80 116 L80 136 Z', fill: '#3B6FD8' });
    shapes.push({ t: 'path', d: 'M100 126 L120 116 L120 136 Z', fill: '#3B6FD8' });
    shapes.push({ t: 'circle', cx: 100, cy: 126, r: 5, fill: '#2A55AE' });
  }
  if (gear.includes('crown') || (v >= 85 && !asleep && !gear.includes('sunhat'))) {
    shapes.push({ t: 'path', d: 'M76 40 L82 16 L92 30 L100 10 L108 30 L118 16 L124 40 Z', fill: '#FFC94A' });
    shapes.push({ t: 'path', d: 'M76 40 h48', stroke: '#E7A31F', sw: 4 });
    shapes.push({ t: 'circle', cx: 100, cy: 14, r: 4, fill: '#FF8FA3' });
  }
  return { shapes, scale: scaleFor(v) };
}
