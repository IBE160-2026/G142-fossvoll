// The next Workout in the rotation (AD-17). Pure: no React, no Dexie, no network.

/** How a Session was started: from the rotation, or by switching to another Workout. */
export type SessionSource = "rotation" | "switch";

/**
 * One Session in the history, as the rotation sees it. Stories 1.5 and 1.10 map their
 * `SessionStarted` / `SessionFinished` events onto this.
 */
export interface RotationSession {
  workoutId: string;
  source: SessionSource;
  /** UTC ISO 8601; null while the Session is open (unfinished). */
  finishedAt: string | null;
  /** Frozen at the finish. */
  loggedSetCount: number;
}

/** A Workout in a Split, ordered by `position`. */
export interface RotationWorkout {
  id: string;
  position: number;
}

/**
 * The next Workout: the one after the last finished rotation Session with ≥ 1 Set, in
 * position order, wrapping around. With no such Session, or when its Workout is no longer
 * in the Split, the first Workout. Switch Sessions, zero-Set finishes and open Sessions
 * never advance it. `undefined` only for a Split without Workouts.
 */
export function nextWorkout<W extends RotationWorkout>(
  workouts: readonly W[],
  history: readonly RotationSession[],
): W | undefined {
  const ordered = [...workouts].sort((a, b) => a.position - b.position);
  if (ordered.length === 0) return undefined;

  let last: RotationSession | undefined;
  for (const session of history) {
    if (session.source !== "rotation" || session.finishedAt === null || session.loggedSetCount < 1) continue;
    if (!last || Date.parse(session.finishedAt) > Date.parse(last.finishedAt!)) last = session;
  }
  if (!last) return ordered[0];

  const index = ordered.findIndex((w) => w.id === last.workoutId);
  if (index === -1) return ordered[0];
  return ordered[(index + 1) % ordered.length];
}
