/** One planned Exercise in a Workout: content ids and counts only, never copied text. */
export interface WorkoutExercise {
  exerciseId: string;
  plannedSets: number;
}

export const MIN_PLANNED_SETS = 1;
export const MAX_PLANNED_SETS = 10;

/** `list` with `exerciseId` moved one place up or down; an edge move or unknown id returns an equal list. */
export function moveExercise(
  list: readonly WorkoutExercise[],
  exerciseId: string,
  direction: "up" | "down",
): WorkoutExercise[] {
  const next = list.map((e) => ({ ...e }));
  const from = next.findIndex((e) => e.exerciseId === exerciseId);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= next.length) return next;
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** `list` without `exerciseId`. */
export function removeExercise(list: readonly WorkoutExercise[], exerciseId: string): WorkoutExercise[] {
  return list.filter((e) => e.exerciseId !== exerciseId).map((e) => ({ ...e }));
}

/** `list` with the planned Sets of `exerciseId` set to `plannedSets`. */
export function setPlannedSets(
  list: readonly WorkoutExercise[],
  exerciseId: string,
  plannedSets: number,
): WorkoutExercise[] {
  return list.map((e) => (e.exerciseId === exerciseId ? { ...e, plannedSets } : { ...e }));
}

/** Whether a typed planned-Set count is a whole number from 1 to 10. */
export function validPlannedSets(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_PLANNED_SETS && value <= MAX_PLANNED_SETS;
}

/** The planned Sets a newly added Exercise starts with. */
export const DEFAULT_PLANNED_SETS = 3;

/** `list` with `exerciseId` appended; an Exercise already in the list returns an equal list. */
export function addExercise(
  list: readonly WorkoutExercise[],
  exerciseId: string,
  plannedSets: number = DEFAULT_PLANNED_SETS,
): WorkoutExercise[] {
  const next = list.map((e) => ({ ...e }));
  if (next.some((e) => e.exerciseId === exerciseId)) return next;
  return [...next, { exerciseId, plannedSets }];
}

export const MAX_OWN_NAME = 40;

/** The trimmed name of an own Workout, or `null` when it is empty or longer than 40 characters. */
export function validOwnWorkoutName(value: string): string | null {
  const name = value.trim();
  return name.length >= 1 && name.length <= MAX_OWN_NAME ? name : null;
}
