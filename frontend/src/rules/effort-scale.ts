// The Effort scales a User can rate Sets on. Pure: no React, no Dexie. Ids are permanent slugs.

export const EFFORT_SCALES = ["rpe", "light-medium-heavy", "one-to-ten"] as const;
export type EffortScale = (typeof EFFORT_SCALES)[number];

/** Used until the User picks one (and for any value this version does not know). */
export const DEFAULT_EFFORT_SCALE: EffortScale = "light-medium-heavy";

/** The stored value as a known scale; unset or unknown gives the default. */
export function normalizeEffortScale(value: unknown): EffortScale {
  return EFFORT_SCALES.find((scale) => scale === value) ?? DEFAULT_EFFORT_SCALE;
}
