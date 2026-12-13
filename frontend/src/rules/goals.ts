// The User's goals: option ids and the rules over the answers. Pure: no React, no Dexie.
// Ids are permanent kebab-case slugs (records store ids, never labels); labels live in `content/`.

export const EXPERIENCES = ["helt-ny", "litt", "mye"] as const;
export const OBJECTIVES = ["bli-sterkere", "bygge-muskler", "ga-ned-i-vekt"] as const;
export const FOCUSES = ["bein", "rygg", "bryst", "mage", "skuldre", "armer", "hele-kroppen"] as const;

export type Experience = (typeof EXPERIENCES)[number];
export type Objective = (typeof OBJECTIVES)[number];
export type Focus = (typeof FOCUSES)[number];

/** Weekly Goal: whole Workouts a week. */
export const WEEKLY_GOAL_MIN = 1;
export const WEEKLY_GOAL_MAX = 7;

/** The answers on the goals form; an unanswered question is left out (focus: empty). */
export interface GoalAnswers {
  experience?: Experience;
  objective?: Objective;
  /** In the order of `FOCUSES`. */
  focus: Focus[];
  weeklyGoal?: number;
}

/** The data of a `GoalChange` event: complete answers, valid from an ISO Week (`YYYY-Www`). */
export interface GoalData {
  experience: Experience;
  objective: Objective;
  focus: Focus[];
  weeklyGoal: number;
  /** Equipment ids; asked in Story 2.4. */
  equipment?: string[];
  effectiveFromWeek: string;
}

export const EMPTY_ANSWERS: GoalAnswers = { focus: [] };

/** The question groups, in the order the form asks them. */
export type GoalGroup = "experience" | "objective" | "focus" | "weeklyGoal";

export function validWeeklyGoal(value: number | undefined): value is number {
  return value !== undefined && Number.isInteger(value) && value >= WEEKLY_GOAL_MIN && value <= WEEKLY_GOAL_MAX;
}

/** The first unanswered group, or `undefined` when all four are answered. */
export function firstMissing(answers: GoalAnswers): GoalGroup | undefined {
  if (!answers.experience) return "experience";
  if (!answers.objective) return "objective";
  if (answers.focus.length === 0) return "focus";
  if (!validWeeklyGoal(answers.weeklyGoal)) return "weeklyGoal";
  return undefined;
}

/** Toggles one focus chip, keeping the canonical order. */
export function toggleFocus(focus: readonly Focus[], id: Focus): Focus[] {
  return FOCUSES.filter((f) => (f === id ? !focus.includes(f) : focus.includes(f)));
}

const oneOf = <T extends string>(ids: readonly T[], value: unknown): T | undefined =>
  ids.find((id) => id === value);

/** Answers from stored (maybe older or damaged) data: unknown ids are dropped. */
export function normalizeAnswers(value: unknown): GoalAnswers {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const focus = Array.isArray(raw.focus) ? raw.focus : [];
  const answers: GoalAnswers = { focus: FOCUSES.filter((f) => focus.includes(f)) };
  const experience = oneOf(EXPERIENCES, raw.experience);
  const objective = oneOf(OBJECTIVES, raw.objective);
  if (experience) answers.experience = experience;
  if (objective) answers.objective = objective;
  if (validWeeklyGoal(raw.weeklyGoal as number | undefined)) answers.weeklyGoal = raw.weeklyGoal as number;
  return answers;
}

/** The answers of a stored `GoalChange`. */
export function answersOf(goal: GoalData): GoalAnswers {
  return normalizeAnswers(goal);
}

/**
 * The Weekly Goal that applied in an ISO Week (`YYYY-Www`): the latest change effective from
 * that Week or earlier, so a change never reaches back into past Weeks (AR-15). `changes` are
 * in written order, so a later change in the same Week wins. `undefined` when none applied yet.
 */
export function weeklyGoalForWeek(
  changes: readonly Pick<GoalData, "weeklyGoal" | "effectiveFromWeek">[],
  week: string,
): number | undefined {
  let found: number | undefined;
  let foundWeek = "";
  for (const c of changes) {
    if (c.effectiveFromWeek <= week && c.effectiveFromWeek >= foundWeek) {
      found = c.weeklyGoal;
      foundWeek = c.effectiveFromWeek;
    }
  }
  return found;
}

/** Whether complete answers differ from a goal in any of the four groups (focus compared as a set). */
export function answersDiffer(answers: GoalAnswers, goal: GoalData): boolean {
  return (
    answers.experience !== goal.experience ||
    answers.objective !== goal.objective ||
    answers.weeklyGoal !== goal.weeklyGoal ||
    answers.focus.length !== goal.focus.length ||
    answers.focus.some((f) => !goal.focus.includes(f))
  );
}

/**
 * Equipment ids from stored (maybe older or damaged) data: unknown ids are dropped, no
 * duplicates, in the order of `knownIds` (the content order). `knownIds` is passed in because
 * `rules/` imports no `content/` runtime.
 */
export function normalizeEquipment(value: unknown, knownIds: readonly string[]): string[] {
  const ids = Array.isArray(value) ? value : [];
  return knownIds.filter((id) => ids.includes(id));
}
