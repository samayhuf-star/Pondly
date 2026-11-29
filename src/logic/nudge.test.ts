import { nudgedRecently, timeAgo } from './nudge';
import { pondBuddy } from './buddy';

describe('nudgedRecently', () => {
  const now = Date.parse('2026-11-29T12:00:00Z');
  it('is true within the hour', () => {
    expect(nudgedRecently('2026-11-29T11:30:00Z', now)).toBe(true);
  });
  it('is false after an hour or when never nudged', () => {
    expect(nudgedRecently('2026-11-29T10:59:00Z', now)).toBe(false);
    expect(nudgedRecently(null, now)).toBe(false);
    expect(nudgedRecently(undefined, now)).toBe(false);
    expect(nudgedRecently('not a date', now)).toBe(false);
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-11-29T12:00:00Z');
  it('formats recent times', () => {
    expect(timeAgo('2026-11-29T11:59:40Z', now)).toBe('just now');
    expect(timeAgo('2026-11-29T11:45:00Z', now)).toBe('15 min ago');
    expect(timeAgo('2026-11-29T09:00:00Z', now)).toBe('3 h ago');
  });
  it('falls back to a date for old nudges and empty for bad input', () => {
    expect(timeAgo('2026-11-20T09:00:00Z', now)).toMatch(/Nov/);
    expect(timeAgo('', now)).toBe('');
  });
});

describe('pondBuddy', () => {
  it('defaults to Pip', () => {
    expect(pondBuddy(undefined, undefined).id).toBe('pip');
    expect(pondBuddy('nope', 'pip').name).toBe('Pip');
  });
  it('dresses a penguin buddy in the chosen colourway', () => {
    const b = pondBuddy('pip', 'minty');
    expect(b.species).toBe('penguin');
    expect(b.name).toBe('Minty');
    expect(b.body).toBe('#2A9D8F');
  });
  it('keeps other animals as they are, whatever colourway is chosen', () => {
    const b = pondBuddy('otto', 'minty');
    expect(b.name).toBe('Otto');
    expect(b.species).toBe('otter');
  });
});
