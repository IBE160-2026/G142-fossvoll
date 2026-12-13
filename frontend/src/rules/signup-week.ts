// The sign-up Week: derived, never stored (AR-7). Pure: no React, no Dexie, no network.
import { isoWeek } from "./iso-week";
import { localDate } from "./local-date";

/**
 * The ISO Week (`YYYY-Www`) of sign-up: the Week of the first `GoalChange` (written by
 * onboarding Step 3), or for a profile without one the Week of the first `SplitChosen`.
 * `undefined` when neither exists.
 */
export function signUpWeek(
  firstGoalWeek: string | undefined,
  firstSplitChosenAt: string | undefined,
  timeZone: string,
): string | undefined {
  if (firstGoalWeek) return firstGoalWeek;
  if (firstSplitChosenAt) return isoWeek(localDate(new Date(firstSplitChosenAt), timeZone));
  return undefined;
}
