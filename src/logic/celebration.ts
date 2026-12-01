/**
 * The goal celebration plays once, on the sip that crosses today's goal.
 * Opening the app already above the goal, or crossing again later the same day, stays quiet.
 */
export function shouldCelebrateGoal(input: {
  previousMl: number;
  nextMl: number;
  goalMl: number;
  celebratedDay: string | null;
  todayKey: string;
}): boolean {
  if (input.celebratedDay === input.todayKey) return false;
  if (!(input.goalMl > 0)) return false;
  return input.previousMl < input.goalMl && input.nextMl >= input.goalMl;
}
