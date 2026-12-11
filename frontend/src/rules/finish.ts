// The Finish view's derived values. Pure: no React, no Dexie, no network.

/** "Hvordan føltes økta?" */
export const FEELINGS = ["lett", "passe", "tung"] as const;
export type Feeling = (typeof FEELINGS)[number];

/** "Hvordan var energien?" */
export const ENERGIES = ["lav", "grei", "hoy"] as const;
export type Energy = (typeof ENERGIES)[number];

/** The Buddy line category that answers the Finish questions. */
export type FinishFeedbackCategory = "finish-lett" | "finish-passe" | "finish-tung" | "finish-lav" | "finish-skip";

/**
 * Buddy's Finish feedback: a Lav energy answer wins; otherwise the feeling answer picks the
 * line (one answer alone is enough); no answer (or Hopp over) gives the skip line.
 */
export function finishFeedbackCategory(feeling?: Feeling, energy?: Energy): FinishFeedbackCategory {
  if (energy === "lav") return "finish-lav";
  if (feeling) return `finish-${feeling}`;
  return "finish-skip";
}

/** Whole minutes from the start to the finish (UTC ISO 8601), at least 1. */
export function sessionMinutes(startedAt: string, finishedAt: string): number {
  const ms = Date.parse(finishedAt) - Date.parse(startedAt);
  return Number.isFinite(ms) ? Math.max(1, Math.floor(ms / 60_000)) : 1;
}
