/** Snapshot pushed to the Pondly Home Screen widget. */
export interface HydrationWidgetState {
  ml: number;
  goalMl: number;
  percent: number;
  streak: number;
}

function whole(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

/** Today's ml, percent of goal (capped at 100), and streak for the widget. */
export function formatWidgetState(ml: number, goalMl: number, streak: number): HydrationWidgetState {
  const safeMl = whole(ml);
  const safeGoal = whole(goalMl);
  const percent = safeGoal > 0 ? Math.min(100, Math.round((safeMl / safeGoal) * 100)) : 0;
  return { ml: safeMl, goalMl: safeGoal, percent, streak: whole(streak) };
}
