// XP rules. Pure: no React, no Dexie, no network. Derived each time, never stored.
import type { SnapshotExercise } from "./session";

/** XP for each logged Set, extra Sets included. */
export const XP_PER_SET = 15;
/** XP for finishing at the Garderobe (Story 1.10 adds it to the bar). */
export const FINISH_BONUS = 50;

/** The Session XP bar's total: every planned Set × 15, plus the finish bonus (6 × 3 → 320). */
export function xpTotal(snapshot: { exercises: readonly Pick<SnapshotExercise, "plannedSets">[] }): number {
  return snapshot.exercises.reduce((sum, e) => sum + e.plannedSets, 0) * XP_PER_SET + FINISH_BONUS;
}

/**
 * The bar's fill before the Garderobe: 15 per earned Set (extra Sets included), capped at
 * the total less the finish bonus, never below 0.
 */
export function xpFill(earnedSets: number, total: number): number {
  return Math.max(0, Math.min(earnedSets * XP_PER_SET, total - FINISH_BONUS));
}

/** A finished Session's XP: 15 per earned Set (extra Sets included) plus the finish bonus. */
export function sessionXp(earnedSets: number): number {
  return earnedSets * XP_PER_SET + FINISH_BONUS;
}
