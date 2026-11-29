import { Companion } from '../logic/companion';
import { PipDef, clamp } from '../logic/hydration';
import { Mood, scaleFor } from '../logic/vitality';
import { Look, Shape, buildPip, mix } from './pipShapes';

/**
 * Pond buddies, drawn in the same rounded geometric language as Pip: one body around
 * (100, 112), feet near y=186, pale belly, pink accent, simple eyes, blush when healthy.
 * Pure (no React), so it can be tested. Paint order: tail/feet, limbs, body, belly,
 * species parts, accent, face, mood extras.
 */

const INK = '#0B2A3C';
const GREY = '#9AA7B2';
const PINK = '#FF8FA3';
const GOLD = '#FFC94A';
const ORANGE = '#FFA63D';

interface Kit {
  s: Shape[];
  look: Look;
  v: number;
  mood: Mood;
  asleep: boolean;
  thrilled: boolean;
  sad: boolean; // thirsty or parched
  droop: number; // 0 healthy .. 1 wilted
  plump: number; // 0 thin .. 1 plump
  rx: number; // body half-width
  faded: number;
  coat: string;
  dark: string;
  belly: string;
  accent: string;
}

function kitFor(c: Companion, look: Look): Kit {
  const v = clamp(look.vitality, 0, 100);
  const mood: Mood = look.cheer ? 'thrilled' : look.mood;
  const faded = clamp((50 - v) / 50, 0, 1) * 0.55;
  const plump = clamp(v / 100, 0, 1);
  const coat = mix(c.body, GREY, faded);
  return {
    s: [],
    look,
    v,
    mood,
    asleep: mood === 'sleeping',
    thrilled: mood === 'thrilled',
    sad: mood === 'thirsty' || mood === 'parched',
    droop: clamp((50 - v) / 50, 0, 1),
    plump,
    rx: 50 + plump * 20,
    faded,
    coat,
    dark: mix(coat, INK, 0.3),
    belly: mix(c.belly, '#F1F5F8', faded),
    accent: mix(c.accent, GREY, faded),
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ---------- shared parts ----------

/** Arms, wings or flippers: raised when thrilled, hanging when sad or weak, flapping gently when well. */
function limbs(k: Kit, cy = 124, rx = 12, ry = 34, fill = k.coat) {
  const sag = k.sad ? Math.max(k.droop, 0.8) : k.droop;
  const base = k.thrilled ? -58 : k.asleep ? 10 : lerp(30, 12, sag) - k.plump * 6;
  const flap = (k.look.sway ?? 0) * (k.thrilled ? 14 : 6) * (1 - sag * 0.8);
  const fx = k.rx - 8;
  k.s.push({ t: 'ellipse', cx: 100 - fx, cy, rx, ry, fill, rotation: base + flap });
  k.s.push({ t: 'ellipse', cx: 100 + fx, cy, rx, ry, fill, rotation: -(base - flap) });
}

function body(k: Kit, cy = 112, ry = 76, widen = 0) {
  k.s.push({ t: 'ellipse', cx: 100, cy, rx: k.rx + widen, ry, fill: k.coat });
}

function belly(k: Kit, cy = 138, ry = 50, inset = 14) {
  k.s.push({ t: 'ellipse', cx: 100, cy, rx: k.rx - inset, ry, fill: k.belly });
}

function feet(k: Kit, fill: string, rx = 19) {
  k.s.push({ t: 'ellipse', cx: 74, cy: 186, rx, ry: 8, fill });
  k.s.push({ t: 'ellipse', cx: 126, cy: 186, rx, ry: 8, fill });
}

/** Pip-style scarf with a hanging tail. */
function scarf(k: Kit, y: number) {
  const half = k.rx * Math.sqrt(Math.max(0, 1 - ((y - 112) / 76) ** 2)) - 10;
  k.s.push({ t: 'ellipse', cx: 100, cy: y, rx: half, ry: 9, fill: k.accent });
  k.s.push({ t: 'path', d: `M114 ${y + 2} h16 v28 q0 8 -8 8 q-8 0 -8 -8 Z`, fill: k.accent });
}

/** Small bow (cat collar, owl bow tie). */
function bow(k: Kit, cx: number, cy: number) {
  k.s.push({ t: 'path', d: `M${cx} ${cy} L${cx - 16} ${cy - 10} Q${cx - 20} ${cy} ${cx - 16} ${cy + 10} Z`, fill: k.accent });
  k.s.push({ t: 'path', d: `M${cx} ${cy} L${cx + 16} ${cy - 10} Q${cx + 20} ${cy} ${cx + 16} ${cy + 10} Z`, fill: k.accent });
  k.s.push({ t: 'circle', cx, cy, r: 5, fill: mix(k.accent, INK, 0.15) });
}

function cheeks(k: Kit, y = 94, dx = 38) {
  if (k.v < 55 || k.asleep) return;
  const blush = mix('#FFFFFF', PINK, k.v >= 80 ? 0.75 : 0.45);
  k.s.push({ t: 'ellipse', cx: 100 - dx, cy: y, rx: 9, ry: 5.5, fill: blush });
  k.s.push({ t: 'ellipse', cx: 100 + dx, cy: y, rx: 9, ry: 5.5, fill: blush });
}

/** Same eye language as Pip: open with a shine, half lids when parched or tired, arcs when happy or asleep. */
function eyes(k: Kit, cy = 80, dx = 22, r = 13, lid = k.coat) {
  const tired = k.v < 30 && !k.asleep && !k.thrilled;
  const lids = tired || k.mood === 'parched';
  const xs = [100 - dx, 100 + dx];
  const arc = (cx: number, up: boolean) =>
    k.s.push({ t: 'path', d: up ? `M${cx - r + 2} ${cy + 2} Q${cx} ${cy - 12} ${cx + r - 2} ${cy + 2}` : `M${cx - r + 2} ${cy - 2} Q${cx} ${cy + 10} ${cx + r - 2} ${cy - 2}`, stroke: '#FFFFFF', sw: 5 });
  for (const cx of xs) {
    if (k.asleep) { arc(cx, false); continue; }
    if (k.thrilled) { arc(cx, true); continue; }
    if (k.look.blink && !lids) {
      k.s.push({ t: 'path', d: `M${cx - r + 2} ${cy + 2} h${2 * r - 4}`, stroke: '#FFFFFF', sw: 4.5 });
      continue;
    }
    k.s.push({ t: 'circle', cx, cy, r, fill: '#FFFFFF' });
    k.s.push({ t: 'circle', cx, cy: cy + 2, r: k.mood === 'thirsty' ? r * 0.46 : r * 0.58, fill: INK });
    k.s.push({ t: 'circle', cx: cx + 2.5, cy: cy - 1, r: 2.4, fill: '#FFFFFF' });
    if (lids) {
      k.s.push({ t: 'path', d: `M${cx - r - 1} ${cy} a${r + 1} ${r + 1} 0 0 1 ${2 * r + 2} 0 Z`, fill: lid });
      k.s.push({ t: 'path', d: `M${cx - r} ${cy} h${2 * r}`, stroke: INK, sw: 3 });
    }
  }
}

/** Mouth for buddies without a beak. */
function mouth(k: Kit, y: number, w = 10, line = INK) {
  if (k.thrilled) {
    k.s.push({ t: 'path', d: `M${100 - w - 2} ${y - 2} Q100 ${y + 18} ${100 + w + 2} ${y - 2} Z`, fill: '#C2403A' });
    k.s.push({ t: 'ellipse', cx: 100, cy: y + 7, rx: w * 0.5, ry: 3, fill: PINK });
  } else if (k.mood === 'parched') {
    k.s.push({ t: 'path', d: `M${100 - w} ${y + 5} Q100 ${y - 3} ${100 + w} ${y + 5}`, stroke: line, sw: 3 });
  } else if (k.mood === 'thirsty' || k.asleep) {
    k.s.push({ t: 'path', d: `M${100 - w * 0.6} ${y + 2} h${w * 1.2}`, stroke: line, sw: 3 });
  } else {
    k.s.push({ t: 'path', d: `M${100 - w} ${y} Q100 ${y + 9} ${100 + w} ${y}`, stroke: line, sw: 3 });
  }
}

function star(k: Kit, x: number, y: number, s: number) {
  k.s.push({ t: 'path', d: `M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3} Z`, fill: GOLD });
}

/** Sweat drop when behind, Zs when asleep, gold sparkles when thriving. */
function extras(k: Kit, dropX = 152, dropY = 60) {
  if (k.sad) {
    const big = k.mood === 'parched';
    k.s.push({ t: 'path', d: big ? `M${dropX} ${dropY - 4} q-10 15 0 22 q10 -7 0 -22 Z` : `M${dropX} ${dropY} q-8 12 0 18 q8 -6 0 -18 Z`, fill: '#7DD3FC' });
  }
  if (k.asleep) {
    k.s.push({ t: 'path', d: 'M150 34 h16 l-16 16 h16', stroke: '#5B7C99', sw: 4 });
    k.s.push({ t: 'path', d: 'M170 14 h11 l-11 11 h11', stroke: '#5B7C99', sw: 3 });
  }
  if (k.v >= 80 && !k.asleep) {
    star(k, 30, 52, 9);
    star(k, 172, 64, 7);
    star(k, 158, 20, 5);
  }
}

// ---------- species ----------

function camel(k: Kit) {
  feet(k, k.dark, 17);
  // hump peeking over the back
  k.s.push({ t: 'ellipse', cx: 140, cy: 56, rx: 30, ry: 26, fill: k.dark, rotation: 25 });
  limbs(k, 128);
  body(k);
  belly(k);
  // ears and a fluffy tuft
  const ex = k.rx - 12;
  const earTilt = k.sad ? 60 : 30;
  k.s.push({ t: 'ellipse', cx: 100 - ex, cy: 46, rx: 8, ry: 15, fill: k.coat, rotation: -earTilt });
  k.s.push({ t: 'ellipse', cx: 100 + ex, cy: 46, rx: 8, ry: 15, fill: k.coat, rotation: earTilt });
  k.s.push({ t: 'ellipse', cx: 100 - ex, cy: 47, rx: 4, ry: 9, fill: mix(k.belly, PINK, 0.4), rotation: -earTilt });
  k.s.push({ t: 'ellipse', cx: 100 + ex, cy: 47, rx: 4, ry: 9, fill: mix(k.belly, PINK, 0.4), rotation: earTilt });
  for (const [x, y] of [[88, 40], [100, 35], [112, 40]]) k.s.push({ t: 'circle', cx: x, cy: y, r: 9, fill: k.dark });
  scarf(k, 126);
  cheeks(k, 92, 42);
  eyes(k, 76);
  // muzzle with nostrils
  k.s.push({ t: 'ellipse', cx: 100, cy: 102, rx: 25, ry: 16, fill: k.belly });
  k.s.push({ t: 'ellipse', cx: 92, cy: 97, rx: 2.8, ry: 2, fill: INK });
  k.s.push({ t: 'ellipse', cx: 108, cy: 97, rx: 2.8, ry: 2, fill: INK });
  mouth(k, 106, 9);
  extras(k, 156, 74);
}

function otter(k: Kit) {
  k.s.push({ t: 'ellipse', cx: 154, cy: 166, rx: 13, ry: 34, fill: k.dark, rotation: -52 });
  feet(k, k.dark);
  limbs(k, 128, 12, 32);
  body(k);
  belly(k, 140, 48);
  const ex = k.rx - 14;
  k.s.push({ t: 'circle', cx: 100 - ex, cy: 48, r: 12, fill: k.coat });
  k.s.push({ t: 'circle', cx: 100 + ex, cy: 48, r: 12, fill: k.coat });
  k.s.push({ t: 'circle', cx: 100 - ex, cy: 49, r: 6, fill: k.belly });
  k.s.push({ t: 'circle', cx: 100 + ex, cy: 49, r: 6, fill: k.belly });
  scarf(k, 122);
  // muzzle, nose, whiskers
  k.s.push({ t: 'ellipse', cx: 100, cy: 100, rx: 30, ry: 18, fill: k.belly });
  cheeks(k, 96, 40);
  eyes(k, 78);
  k.s.push({ t: 'ellipse', cx: 100, cy: 92, rx: 7.5, ry: 5, fill: INK });
  for (const sx of [-1, 1]) {
    k.s.push({ t: 'path', d: `M${100 + sx * 16} 98 L${100 + sx * 38} 93`, stroke: k.dark, sw: 2 });
    k.s.push({ t: 'path', d: `M${100 + sx * 16} 102 L${100 + sx * 38} 104`, stroke: k.dark, sw: 2 });
  }
  mouth(k, 102, 8);
  extras(k);
}

function cat(k: Kit) {
  // curled tail
  k.s.push({ t: 'path', d: 'M146 178 Q190 160 170 112', stroke: k.coat, sw: 14 });
  feet(k, k.belly, 17);
  limbs(k, 128, 11, 32);
  // pointy ears (droop outward when sad)
  const tip = k.sad ? 30 : 16;
  const ex = k.rx - 6;
  k.s.push({ t: 'path', d: `M${100 - ex - 4} 62 L${100 - ex + 2} ${tip} L${100 - ex + 34} 46 Z`, fill: k.coat });
  k.s.push({ t: 'path', d: `M${100 + ex + 4} 62 L${100 + ex - 2} ${tip} L${100 + ex - 34} 46 Z`, fill: k.coat });
  k.s.push({ t: 'path', d: `M${100 - ex + 4} 54 L${100 - ex + 6} ${tip + 12} L${100 - ex + 22} 48 Z`, fill: mix(k.belly, PINK, 0.55) });
  k.s.push({ t: 'path', d: `M${100 + ex - 4} 54 L${100 + ex - 6} ${tip + 12} L${100 + ex - 22} 48 Z`, fill: mix(k.belly, PINK, 0.55) });
  body(k);
  belly(k);
  bow(k, 100, 118);
  cheeks(k, 94, 40);
  eyes(k, 80);
  k.s.push({ t: 'path', d: 'M94 92 h12 l-6 7 Z', fill: PINK });
  for (const sx of [-1, 1]) {
    k.s.push({ t: 'path', d: `M${100 + sx * 22} 98 L${100 + sx * 48} 94`, stroke: '#FFFFFF', sw: 2 });
    k.s.push({ t: 'path', d: `M${100 + sx * 22} 102 L${100 + sx * 48} 104`, stroke: '#FFFFFF', sw: 2 });
  }
  if (!k.thrilled && !k.sad && !k.asleep) {
    k.s.push({ t: 'path', d: 'M91 102 Q95.5 107 100 102 Q104.5 107 109 102', stroke: '#FFFFFF', sw: 2.5 });
  } else {
    mouth(k, 103, 8, '#FFFFFF');
  }
  extras(k);
}

function owl(k: Kit) {
  feet(k, mix(ORANGE, GREY, k.faded * 0.8), 14);
  limbs(k, 126, 14, 38, k.dark);
  body(k);
  belly(k, 140, 48);
  // chevron feathers on the belly
  const chev = mix(k.belly, k.coat, 0.3);
  for (const [x, y] of [[88, 138], [112, 138], [100, 154], [88, 170], [112, 170]]) {
    k.s.push({ t: 'path', d: `M${x - 7} ${y} l7 6 l7 -6`, stroke: chev, sw: 3 });
  }
  // ear tufts (flatten when sad)
  const tuft = k.sad ? 34 : 14;
  k.s.push({ t: 'path', d: `M64 52 L58 ${tuft} L88 42 Z`, fill: k.dark });
  k.s.push({ t: 'path', d: `M136 52 L142 ${tuft} L112 42 Z`, fill: k.dark });
  // facial discs
  const disc = mix(k.belly, '#FFFFFF', 0.3);
  k.s.push({ t: 'circle', cx: 77, cy: 80, r: 23, fill: disc });
  k.s.push({ t: 'circle', cx: 123, cy: 80, r: 23, fill: disc });
  bow(k, 100, 120);
  cheeks(k, 100, 44);
  eyes(k, 80, 23, 14, disc);
  const beak = mix(ORANGE, GREY, k.faded * 0.8);
  if (k.thrilled) {
    k.s.push({ t: 'path', d: 'M92 92 L108 92 L100 100 Z', fill: beak });
    k.s.push({ t: 'path', d: 'M94 102 L106 102 L100 110 Z', fill: beak });
  } else {
    k.s.push({ t: 'path', d: k.mood === 'parched' ? 'M94 96 L106 96 L100 108 Z' : 'M93 93 L107 93 L100 106 Z', fill: beak });
  }
  extras(k);
}

function dolphin(k: Kit) {
  // tail flukes take the place of feet
  const fluke = k.dark;
  k.s.push({ t: 'path', d: 'M100 172 Q82 196 58 190 Q80 184 100 160 Q120 184 142 190 Q118 196 100 172 Z', fill: fluke });
  // dorsal fin behind the head
  k.s.push({ t: 'path', d: k.sad ? 'M110 44 Q138 34 146 46 Q132 50 128 62 Z' : 'M108 44 Q130 12 142 22 Q128 36 128 60 Z', fill: k.coat });
  limbs(k, 128, 11, 30);
  body(k, 110, 74);
  belly(k, 136, 48, 16);
  scarf(k, 122);
  k.s.push({ t: 'ellipse', cx: 100, cy: 44, rx: 5, ry: 3, fill: k.dark });
  cheeks(k, 90, 40);
  eyes(k, 76);
  // rostrum
  k.s.push({ t: 'ellipse', cx: 100, cy: 102, rx: 22, ry: 12, fill: k.belly });
  mouth(k, 104, 12, k.dark);
  extras(k);
}

function koala(k: Kit) {
  feet(k, k.dark);
  limbs(k, 128);
  body(k);
  belly(k);
  // big fluffy ears, drooping a little when sad
  const ex = k.rx - 4;
  const ey = k.sad ? 62 : 52;
  const inner = mix(k.belly, PINK, 0.3);
  k.s.push({ t: 'circle', cx: 100 - ex, cy: ey, r: 27, fill: k.coat });
  k.s.push({ t: 'circle', cx: 100 + ex, cy: ey, r: 27, fill: k.coat });
  k.s.push({ t: 'circle', cx: 100 - ex, cy: ey + 2, r: 16, fill: inner });
  k.s.push({ t: 'circle', cx: 100 + ex, cy: ey + 2, r: 16, fill: inner });
  scarf(k, 126);
  cheeks(k, 100, 40);
  eyes(k, 82, 27, 12);
  k.s.push({ t: 'ellipse', cx: 100, cy: 96, rx: 12, ry: 15, fill: mix(INK, k.coat, 0.2) });
  k.s.push({ t: 'ellipse', cx: 97, cy: 90, rx: 3, ry: 4, fill: '#FFFFFF' });
  mouth(k, 115, 7);
  extras(k);
}

function frog(k: Kit) {
  // webbed feet
  const foot = k.dark;
  feet(k, foot, 20);
  for (const fx of [74, 126]) for (const d of [-14, 0, 14]) k.s.push({ t: 'circle', cx: fx + d, cy: 190, r: 4.5, fill: foot });
  limbs(k, 132, 11, 30);
  body(k, 118, 70, 6);
  belly(k, 144, 42, 12);
  // eye bumps on top of the head
  k.s.push({ t: 'circle', cx: 72, cy: 56, r: 23, fill: k.coat });
  k.s.push({ t: 'circle', cx: 128, cy: 56, r: 23, fill: k.coat });
  scarf(k, 122);
  cheeks(k, 98, 48);
  eyes(k, 54, 28, 14);
  k.s.push({ t: 'circle', cx: 94, cy: 82, r: 2.2, fill: k.dark });
  k.s.push({ t: 'circle', cx: 106, cy: 82, r: 2.2, fill: k.dark });
  if (k.thrilled) {
    k.s.push({ t: 'path', d: 'M70 92 Q100 124 130 92 Q100 102 70 92 Z', fill: '#C2403A' });
  } else if (k.sad) {
    k.s.push({ t: 'path', d: 'M78 100 Q100 90 122 100', stroke: k.dark, sw: 4 });
  } else {
    k.s.push({ t: 'path', d: 'M70 92 Q100 112 130 92', stroke: k.dark, sw: 4 });
  }
  extras(k, 160, 30);
}

const BUILDERS: Record<Exclude<Companion['species'], 'penguin'>, (k: Kit) => void> = {
  camel,
  otter,
  cat,
  owl,
  dolphin,
  koala,
  frog,
};

/** The PipDef Pip would use for a penguin companion (accent becomes the scarf). */
export function pipDefFor(c: Companion): PipDef {
  return { id: c.id, name: c.name, body: c.body, belly: c.belly, gill: c.accent, unlock: '', needStreak: 0, needTotalLitres: 0 };
}

/** Everything drawn for a pond buddy, in paint order, plus the body scale. */
export function buildBuddy(companion: Companion, look: Look): { shapes: Shape[]; scale: number } {
  if (companion.species === 'penguin') return buildPip(pipDefFor(companion), look);
  const k = kitFor(companion, look);
  BUILDERS[companion.species](k);
  return { shapes: k.s, scale: scaleFor(k.v) };
}
