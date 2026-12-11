// Level: never stored, always derived from the finishes.

/** A finished Session, as the Level sees it. */
export interface LevelFinish {
  /** Frozen at the finish. */
  loggedSetCount: number;
}

/** Level = 1 + the number of finished Sessions with at least one logged Set. */
export function level(finishes: readonly LevelFinish[]): number {
  return 1 + finishes.filter((f) => f.loggedSetCount >= 1).length;
}

/**
 * The frozen finishes in a Session event log (each `SessionFinished`'s data). Any event of
 * another type is ignored, so the whole log can be passed in.
 */
export function finishesOf(events: readonly { type: string; data: unknown }[]): LevelFinish[] {
  return events.filter((e) => e.type === "SessionFinished").map((e) => e.data as LevelFinish);
}
