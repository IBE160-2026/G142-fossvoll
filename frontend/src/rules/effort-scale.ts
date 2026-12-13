// The Effort scales a User can rate Sets on. Pure: no React, no Dexie. Ids are permanent slugs.

export const EFFORT_SCALES = ["rpe", "light-medium-heavy", "one-to-ten"] as const;
export type EffortScale = (typeof EFFORT_SCALES)[number];

/** Used until the User picks one (and for any value this version does not know). */
export const DEFAULT_EFFORT_SCALE: EffortScale = "light-medium-heavy";

/** The stored value as a known scale; unset or unknown gives the default. */
export function normalizeEffortScale(value: unknown): EffortScale {
  return EFFORT_SCALES.find((scale) => scale === value) ?? DEFAULT_EFFORT_SCALE;
}

export const LMT_VALUES = ["light", "medium", "heavy"] as const;
export type LmtValue = (typeof LMT_VALUES)[number];

/** How hard a Set felt, with the scale it was logged on (a later scale switch never changes it). */
export type Effort =
  | { scale: "rpe" | "one-to-ten"; value: number }
  | { scale: "light-medium-heavy"; value: LmtValue };

/** The numeric scales: range and step of the Stepper. */
export const EFFORT_RANGE = {
  rpe: { min: 1, max: 10, step: 0.5 },
  "one-to-ten": { min: 1, max: 10, step: 1 },
} as const;

const onGrid = (scale: "rpe" | "one-to-ten", value: number) => {
  const { min, max, step } = EFFORT_RANGE[scale];
  return Number.isFinite(value) && value >= min && value <= max && Number.isInteger((value - min) / step);
};

/** Whether a stored value is a well-formed Effort (unknown scale or value: no). */
export function validEffort(effort: unknown): effort is Effort {
  if (typeof effort !== "object" || effort === null) return false;
  const { scale, value } = effort as { scale?: unknown; value?: unknown };
  if (scale === "light-medium-heavy") return LMT_VALUES.some((v) => v === value);
  if (scale === "rpe" || scale === "one-to-ten") return typeof value === "number" && onGrid(scale, value);
  return false;
}

/**
 * What the Innsats control holds as text → an Effort. Empty means "Ikke valgt": ok, no effort.
 * Anything not on the scale (11, 7,5 on 1–10, "x") is not ok.
 */
export function parseEffort(
  scale: EffortScale,
  text: string,
  parse: (text: string) => number,
): { ok: true; effort?: Effort } | { ok: false } {
  const trimmed = text.trim();
  if (trimmed === "") return { ok: true };
  if (scale === "light-medium-heavy") {
    const value = LMT_VALUES.find((v) => v === trimmed);
    return value ? { ok: true, effort: { scale, value } } : { ok: false };
  }
  const value = parse(trimmed);
  return onGrid(scale, value) ? { ok: true, effort: { scale, value } } : { ok: false };
}
