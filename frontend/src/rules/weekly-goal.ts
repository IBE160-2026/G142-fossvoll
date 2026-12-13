// Weekly Goal progress (AR-12, AR-14, AR-15, AR-18). Pure: no React, no Dexie, no network.
import { weeklyGoalForWeek, type GoalData } from "./goals";
import { isoWeek } from "./iso-week";
import type { SessionEvent } from "./session";

/** A stale (unfinished) Session as the Weekly Goal sees it. */
export interface StaleCounting {
  snapshot: { localStartDate: string };
  /** Live Sets of the Session. */
  liveSetCount: number;
}

/**
 * The local start date of every counting Session: finishes with `loggedSetCount ≥ 1` (frozen,
 * so later Set edits never change them) and stale Sessions with ≥ 1 Set (they count in their
 * start Week before the User answers). Zero-Set finishes and open Sessions never count.
 */
export function countingDates(events: readonly SessionEvent[], stale: readonly StaleCounting[] = []): string[] {
  const starts = new Map<string, string>();
  for (const e of events) if (e.type === "SessionStarted") starts.set(e.id, e.data.localStartDate);
  const dates: string[] = [];
  for (const e of events) {
    if (e.type !== "SessionFinished" || e.data.loggedSetCount < 1) continue;
    const date = starts.get(e.id);
    if (date) dates.push(date);
  }
  for (const s of stale) if (s.liveSetCount >= 1) dates.push(s.snapshot.localStartDate);
  return dates;
}

/** How a Week stands against its goal. */
export interface WeeklyProgress {
  /** Planned Sessions that Week. */
  goal: number;
  /** Counting Sessions that Week (extras count, so it can exceed `goal`). */
  count: number;
  met: boolean;
}

/** Progress for an ISO Week (`YYYY-Www`); `undefined` when no goal applied yet. */
export function weeklyProgress(
  dates: readonly string[],
  goals: readonly Pick<GoalData, "weeklyGoal" | "effectiveFromWeek">[],
  week: string,
): WeeklyProgress | undefined {
  const goal = weeklyGoalForWeek(goals, week);
  if (goal === undefined) return undefined;
  const count = dates.filter((d) => isoWeek(d) === week).length;
  return { goal, count, met: count >= goal };
}
