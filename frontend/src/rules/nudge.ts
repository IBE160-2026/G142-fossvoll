// Progression nudge (FR-23): when an Exercise's heaviest weight has stalled for two Weeks,
// Buddy suggests a small step up at Set 1. Pure: no React, no Dexie, no network.
import { validEffort } from "./effort-scale";
import { isoWeek } from "./iso-week";
import { localDate } from "./local-date";
import { MAX_KG } from "./logging";
import { addDays } from "./streak";

/** How the Exercise is lifted (content `weightType`). */
export type NudgeWeightType = "barbell" | "dumbbell" | "machine" | "cable" | "bodyweight";

/** The step up per weight type; bodyweight Exercises never get a nudge. */
export const NUDGE_STEP_KG: Record<NudgeWeightType, number | undefined> = {
  barbell: 2.5,
  machine: 2.5,
  cable: 2.5,
  dumbbell: 1,
  bodyweight: undefined,
};

/** A logged Set as the nudge rule reads it. */
export interface NudgeSet {
  id: string;
  sessionId: string;
  exerciseId: string;
  weightKg: number;
  loggedAt: string;
  deletedAt?: string | null;
  effort?: unknown;
}

export interface Nudge {
  /** The weight held two Weeks in a row. */
  previousKg: number;
  /** The suggestion: `previousKg` plus the step. */
  suggestedKg: number;
}

/** Whether a rating counts as very hard: RPE ≥ 9.5, 9–10 on 1–10, "Tung". Unrated: never. */
export function veryHard(effort: unknown): boolean {
  if (!validEffort(effort)) return false;
  if (effort.scale === "rpe") return effort.value >= 9.5;
  if (effort.scale === "one-to-ten") return effort.value >= 9;
  return effort.value === "heavy";
}

const tidy = (kg: number) => Math.round(kg * 1000) / 1000;
/** Newest first by `loggedAt`, then by id (UUIDv7 sorts by time). */
const newer = (a: NudgeSet, b: NudgeSet) =>
  a.loggedAt !== b.loggedAt ? (a.loggedAt > b.loggedAt ? a : b) : a.id > b.id ? a : b;

/**
 * The nudge for an Exercise at the start of Session `sessionId`, or `undefined`. Only Sets of
 * earlier Sessions count (the current Session's are left out). Per ISO Week (by `loggedAt`'s
 * local date in `timeZone`) the heaviest live Set decides: when the latest Week with Sets and
 * the Week right before it have the same heaviest weight (> 0), the step is suggested. It is
 * suppressed when the heaviest Set of the latest earlier Session with this Exercise (ties: the
 * last logged of them) was rated very hard.
 */
export function progressionNudge(input: {
  exerciseId: string;
  weightType: NudgeWeightType;
  sets: readonly NudgeSet[];
  sessionId: string;
  timeZone: string;
}): Nudge | undefined {
  const step = NUDGE_STEP_KG[input.weightType];
  if (step === undefined) return undefined;
  const own = input.sets.filter(
    (s) => s.exerciseId === input.exerciseId && !s.deletedAt && s.sessionId !== input.sessionId,
  );
  if (own.length === 0) return undefined;

  const dateOf = (s: NudgeSet) => localDate(new Date(s.loggedAt), input.timeZone);
  const best = new Map<string, number>();
  for (const s of own) {
    const week = isoWeek(dateOf(s));
    best.set(week, Math.max(best.get(week) ?? 0, s.weightKg));
  }
  const newest = own.reduce(newer);
  const latestWeek = isoWeek(dateOf(newest));
  const weekBefore = isoWeek(addDays(dateOf(newest), -7));
  const latestKg = best.get(latestWeek);
  const beforeKg = best.get(weekBefore);
  if (latestKg === undefined || beforeKg === undefined || latestKg !== beforeKg || latestKg <= 0) return undefined;

  // The latest earlier Session with this Exercise: its heaviest Set, the last logged on a tie.
  const lastSession = own.filter((s) => s.sessionId === newest.sessionId);
  const top = Math.max(...lastSession.map((s) => s.weightKg));
  const heaviest = lastSession.filter((s) => s.weightKg === top).reduce(newer);
  if (veryHard(heaviest.effort)) return undefined;

  const suggestedKg = tidy(latestKg + step);
  if (suggestedKg > MAX_KG) return undefined;
  return { previousKg: latestKg, suggestedKg };
}
