// Buddy's Mood (FR-19): derived, never stored. Pure: no React, no Dexie, no network.
import { isoWeek } from "./iso-week";
import { addDays, mondayOf } from "./streak";

export type Mood = "happy" | "sad";

/**
 * Happy by default; sad only when the whole previous calendar Week had no counting Session
 * and none has been saved yet this Week (happy again as soon as one is). Never sad before the
 * first full Week after sign-up has ended: the previous Week must lie after the sign-up Week.
 * `dates` are the local start dates of the counting Sessions (zero-Set Sessions are not in
 * them); `today` is the local date (YYYY-MM-DD).
 */
export function mood(dates: readonly string[], signUp: string | undefined, today: string): Mood {
  if (signUp === undefined) return "happy";
  const previous = isoWeek(addDays(mondayOf(today), -7));
  if (previous <= signUp) return "happy";
  const current = isoWeek(today);
  const weeks = new Set(dates.map(isoWeek));
  return weeks.has(previous) || weeks.has(current) ? "happy" : "sad";
}
