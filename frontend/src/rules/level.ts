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
