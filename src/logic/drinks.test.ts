import { DRINKS, drinkById, effectiveMl } from './drinks';
import { totalMl } from './hydration';
import { weeklyInsights } from './insights';

describe('drinks', () => {
  it('applies hydration factors', () => {
    const f = Object.fromEntries(DRINKS.map((d) => [d.id, d.factor]));
    expect(f).toEqual({ water: 1, sparkling: 1, tea: 0.9, milk: 0.9, juice: 0.85, sports: 0.95, coffee: 0.8 });
    expect(effectiveMl(250, 'coffee')).toBe(200);
  });
  it('treats legacy entries as water', () => {
    expect(drinkById(undefined).id).toBe('water');
    expect(totalMl([{ t: 1, ml: 250 }, { t: 2, ml: 200, drink: 'coffee' }])).toBe(410);
  });
});

describe('weeklyInsights', () => {
  it('summarises 7 days', () => {
    const today = new Date(2026, 11, 15, 10);
    const mk = (d: number) => `2026-12-${`${d}`.padStart(2, '0')}`;
    const log = { [mk(15)]: [{ t: 1, ml: 2000 }], [mk(14)]: [{ t: 1, ml: 1000 }] };
    const r = weeklyInsights(log, {}, 2000, today, 1);
    expect(r.days).toHaveLength(7);
    expect(r.goalHitDays).toBe(1);
    expect(r.best?.key).toBe(mk(15));
    expect(r.averageMl).toBe(429);
  });
});
