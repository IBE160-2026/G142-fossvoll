// Logging a Set: prefill, number parsing, validation, Set numbers and the resume station.
// Pure: no React, no Dexie, no network.
import type { MachineStation } from "./stations";

/** The first Set ever of an Exercise starts at 10 reps and 0 kg (bodyweight allowed). */
export const FIRST_TIME_REPS = 10;
export const FIRST_TIME_KG = 0;
/** The heaviest weight a Set can hold, in kg. */
export const MAX_KG = 500;
/** Reps step by one; kg by the Equipment's `kgStep`. */
export const REPS_STEP = 1;

/** What a Set holds: kg as a decimal, reps as a whole number. */
export interface SetValues {
  weightKg: number;
  reps: number;
}

/** A stored Set as these rules see it (structurally, any stored Set record fits). */
export interface LoggedSet extends SetValues {
  /** UUIDv7: ids sort by the time they were made. */
  id: string;
  exerciseId: string;
  deletedAt?: string | null;
}

/**
 * The newest live (not deleted) Set by UUIDv7 id, of one Exercise when `exerciseId` is
 * given, else of any; `undefined` when there is none.
 */
export function latestSet<T extends LoggedSet>(sets: readonly T[], exerciseId?: string): T | undefined {
  let newest: T | undefined;
  for (const set of sets) {
    if (set.deletedAt || (exerciseId !== undefined && set.exerciseId !== exerciseId)) continue;
    if (!newest || set.id > newest.id) newest = set;
  }
  return newest;
}

/**
 * The values a Logging sheet opens with: the newest Set of that Exercise in any Session
 * (within a Session that is its last Set, across Sessions the latest Session wins), else
 * 10 reps and 0 kg. `fromHistory` is true when they come from a stored Set.
 */
export function prefill(latest: SetValues | null | undefined): { values: SetValues; fromHistory: boolean } {
  if (!latest) return { values: { weightKg: FIRST_TIME_KG, reps: FIRST_TIME_REPS }, fromHistory: false };
  return { values: { weightKg: latest.weightKg, reps: latest.reps }, fromHistory: true };
}

const DECIMAL = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;

/** A typed number with a decimal comma or point ("62,5", "62.5", " 8 "); NaN otherwise. */
export function parseDecimal(text: string): number {
  const trimmed = text.trim();
  if (!DECIMAL.test(trimmed)) return Number.NaN;
  return Number(trimmed.replace(",", "."));
}

/** Rounds away binary noise (0.1 + 0.2), keeping three decimals at most. */
const tidy = (value: number) => Math.round(value * 1000) / 1000;

/** A number as the User reads it: decimal comma, no trailing zeros ("62,5", "60"). */
export function formatDecimal(value: number): string {
  return String(tidy(value)).replace(".", ",");
}

/** − / + on a Stepper: `value` moved by `delta`, kept within [min, max]. An unreadable value starts from `min`. */
export function stepValue(value: number, delta: number, min: number, max: number): number {
  const from = Number.isFinite(value) ? value : min;
  return tidy(Math.min(max, Math.max(min, from + delta)));
}

export type SetField = "weightKg" | "reps";

/** Whether a typed kg value can be logged: a number from 0 to 500. */
export function validKg(weightKg: number): boolean {
  return Number.isFinite(weightKg) && weightKg >= 0 && weightKg <= MAX_KG;
}

/** Whether a typed reps value can be logged: a whole number of at least 1. */
export function validReps(reps: number): boolean {
  return Number.isInteger(reps) && reps >= 1;
}

/**
 * Checks what the User typed. Invalid: reps empty, 0 or not a whole number; kg empty,
 * negative or over 500. `invalid` lists the bad fields in form order (kg, then reps).
 */
export function validateSet(
  text: Record<SetField, string>,
): { ok: true; values: SetValues } | { ok: false; invalid: SetField[] } {
  const weightKg = parseDecimal(text.weightKg);
  const reps = parseDecimal(text.reps);
  const invalid: SetField[] = [];
  if (!validKg(weightKg)) invalid.push("weightKg");
  if (!validReps(reps)) invalid.push("reps");
  if (invalid.length > 0) return { ok: false, invalid };
  return { ok: true, values: { weightKg: tidy(weightKg), reps } };
}

/**
 * That Exercise's live Set count among `sets` (a Session's Sets): the number of its newest
 * Set. The Set being entered is number `setNumber(...) + 1`.
 */
export function setNumber(sets: readonly LoggedSet[], exerciseId: string): number {
  return sets.filter((s) => !s.deletedAt && s.exerciseId === exerciseId).length;
}

/** A Set pip: done ✓ (a logged Set), now ▶ (the next planned Set) or todo (empty). */
export type PipState = "done" | "now" | "todo";

export interface SetPip<T extends LoggedSet = LoggedSet> {
  /** 1-based: pip n stands for the n-th live Set of the Exercise in the Session. */
  n: number;
  state: PipState;
  /** The Set a done pip stands for. */
  set?: T;
}

/**
 * The Set pips of one Exercise among `sets` (a Session's Sets): one per planned Set plus
 * one per logged Set past the plan, so max(planned, logged). Pip n is the n-th live Set,
 * oldest first by id (done); the first pip after them is "now" while fewer than planned are
 * logged; the rest are todo. Extra pips past the plan are done only.
 */
export function setPips<T extends LoggedSet>(planned: number, sets: readonly T[], exerciseId: string): SetPip<T>[] {
  const logged = sets
    .filter((s) => !s.deletedAt && s.exerciseId === exerciseId)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return Array.from({ length: Math.max(planned, logged.length) }, (_, i) => {
    const n = i + 1;
    if (i < logged.length) return { n, state: "done", set: logged[i] };
    return { n, state: i === logged.length ? "now" : "todo" };
  });
}

/**
 * Where Buddy resumes an open Session: the 0-based index of the station of its newest
 * live Set; `undefined` with no Sets (he starts at the door).
 */
export function resumeStationIndex(
  list: readonly Pick<MachineStation, "exercises">[],
  sets: readonly LoggedSet[],
): number | undefined {
  const newest = latestSet(sets);
  if (!newest) return undefined;
  const index = list.findIndex((station) => station.exercises.some((e) => e.exerciseId === newest.exerciseId));
  return index >= 0 ? index : undefined;
}

/** A rest count-up from milliseconds (never negative): "m:ss", from 60 minutes on "h:mm:ss". */
export function formatRest(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}:${two(seconds % 60)}`;
  return `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(seconds % 60)}`;
}
