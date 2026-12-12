// Onboarding Step 5 "Hverdagen din": four fixed yes/no questions and the check of the Weekly
// Goal against them. Pure: no React, no Dexie. Nothing derived is stored.

export const REALITY_QUESTIONS = ["jobb", "travle-helger", "barn", "skole"] as const;
export type RealityQuestion = (typeof REALITY_QUESTIONS)[number];

/** The answers so far: `true` is yes, `false` is no, an unanswered question is left out. */
export type RealityAnswers = Partial<Record<RealityQuestion, boolean>>;

/** The most Workouts a week every "yes" can leave room for, and the floor of the suggestion. */
const BASE_MAX = 6;
const MIN_MAX = 2;

export interface RealityResult {
  /** Each "yes" counts 1. */
  points: number;
  /** The realistic Weekly Goal: 6 − points, never below 2. */
  max: number;
  /** The Weekly Goal is above `max`. */
  conflict: boolean;
  /** The lower number to suggest (`max`); only set on a conflict. */
  suggestion?: number;
}

/** Checks the Weekly Goal against the answers. No goal (or an unreadable one) is never a conflict. */
export function realityCheck(answers: RealityAnswers, weeklyGoal: number | null | undefined): RealityResult {
  const points = REALITY_QUESTIONS.filter((q) => answers[q] === true).length;
  const max = Math.max(MIN_MAX, BASE_MAX - points);
  const conflict = typeof weeklyGoal === "number" && Number.isFinite(weeklyGoal) && weeklyGoal > max;
  return conflict ? { points, max, conflict, suggestion: max } : { points, max, conflict };
}

/** Answers from stored (maybe older or damaged) data: only known ids with a yes/no are kept. */
export function normalizeReality(value: unknown): RealityAnswers {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const answers: RealityAnswers = {};
  for (const q of REALITY_QUESTIONS) {
    if (typeof raw[q] === "boolean") answers[q] = raw[q];
  }
  return answers;
}

/** The first question without an answer, or `undefined` when all four are answered. */
export function firstUnanswered(answers: RealityAnswers): RealityQuestion | undefined {
  return REALITY_QUESTIONS.find((q) => answers[q] === undefined);
}

/** The first question answered yes, or `undefined` when there is none. */
export function firstYes(answers: RealityAnswers): RealityQuestion | undefined {
  return REALITY_QUESTIONS.find((q) => answers[q] === true);
}
