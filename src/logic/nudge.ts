/** Circle nudges: the server allows one per member per hour. */
export const NUDGE_COOLDOWN_MS = 60 * 60 * 1000;

function parse(at: string | number | null | undefined): number | null {
  if (at === null || at === undefined || at === '') return null;
  const t = typeof at === 'number' ? at : Date.parse(at);
  return Number.isFinite(t) ? t : null;
}

/** True while the last nudge to this member is less than an hour old. */
export function nudgedRecently(lastNudgedAt: string | number | null | undefined, now: number = Date.now()): boolean {
  const t = parse(lastNudgedAt);
  return t !== null && now - t >= 0 && now - t < NUDGE_COOLDOWN_MS;
}

/** "just now", "5 min ago", "2 h ago", or a clock time / date for older nudges. */
export function timeAgo(at: string | number | null | undefined, now: Date = new Date()): string {
  const t = parse(at);
  if (t === null) return '';
  const diff = Math.max(0, now.getTime() - t);
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = new Date(t);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
