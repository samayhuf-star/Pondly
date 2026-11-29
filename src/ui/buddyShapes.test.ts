import { COMPANIONS, companionById } from '../logic/companion';
import { PIPS } from '../logic/hydration';
import { Mood } from '../logic/vitality';
import { buildBuddy, pipDefFor } from './buddyShapes';
import { buildPip } from './pipShapes';

const look = { vitality: 70, mood: 'happy' as Mood };

describe('buildBuddy', () => {
  it('draws the penguin with the existing Pip art', () => {
    const pip = companionById('pip');
    const out = buildBuddy(pip, look);
    expect(out.shapes.length).toBeGreaterThan(5);
    expect(out).toEqual(buildPip(pipDefFor(pip), look));
    // Same colours as the starter Pip colourway
    expect(out).toEqual(buildPip(PIPS[0], look));
  });

  it('every species returns a full set of shapes in every mood', () => {
    expect(new Set(COMPANIONS.map((c) => c.species)).size).toBe(8);
    for (const c of COMPANIONS) {
      for (const mood of ['happy', 'thrilled', 'thirsty', 'parched', 'sleeping'] as Mood[]) {
        for (const vitality of [10, 50, 90]) {
          const { shapes, scale } = buildBuddy(c, { vitality, mood, blink: mood === 'happy', sway: 1 });
          expect(shapes.length).toBeGreaterThan(5);
          expect(scale).toBeGreaterThan(0.5);
          for (const s of shapes) {
            if (s.t !== 'path') expect(Number.isFinite(s.cx) && Number.isFinite(s.cy)).toBe(true);
            else expect(s.d).not.toMatch(/NaN|undefined/);
          }
        }
      }
    }
  });

  it('weak buddies are smaller than thriving ones', () => {
    const otto = companionById('otto');
    expect(buildBuddy(otto, { vitality: 10, mood: 'happy' }).scale).toBeLessThan(buildBuddy(otto, { vitality: 95, mood: 'happy' }).scale);
  });

  it('adds Zs when asleep and a sweat drop when parched', () => {
    const koko = companionById('koko');
    const asleep = buildBuddy(koko, { vitality: 60, mood: 'sleeping' }).shapes;
    expect(asleep.some((s) => s.t === 'path' && s.stroke === '#5B7C99')).toBe(true);
    const parched = buildBuddy(koko, { vitality: 60, mood: 'parched' }).shapes;
    expect(parched.some((s) => s.t === 'path' && s.fill === '#7DD3FC')).toBe(true);
  });
});
