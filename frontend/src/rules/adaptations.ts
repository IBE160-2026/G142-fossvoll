// The adaptations the AI may add to a Split option (Story 6.5). Deterministic: the AI only picks
// ids, these rules change the Workouts. Pure: no React, no Dexie, no AI.
import type { Content, Exercise, WorkoutTemplate } from "@/content";

export const FEWER_SETS = "adaptation.fewer-sets";
export const SHORTER_WORKOUTS = "adaptation.shorter-workouts";
export const FOCUS_FIRST = "adaptation.focus-first";

/** At most this many adaptations on one option. */
export const MAX_ADAPTATIONS = 2;
/** A shortened Workout keeps at least this many Exercises. */
export const MIN_EXERCISES = 4;
/** Fewer sets never goes below this many planned Sets. */
export const MIN_PLANNED_SETS = 2;

type ContentData = Pick<Content, "exercises">;

/** Planned Sets above 2 go down by one (3 becomes 2). */
function fewerSets(workouts: WorkoutTemplate[]): WorkoutTemplate[] {
  return workouts.map((w) => ({
    ...w,
    exercises: w.exercises.map((e) => ({
      ...e,
      plannedSets: e.plannedSets > MIN_PLANNED_SETS ? Math.max(MIN_PLANNED_SETS, e.plannedSets - 1) : e.plannedSets,
    })),
  }));
}

/** The last Exercise of each Workout goes while at least 4 remain. */
function shorterWorkouts(workouts: WorkoutTemplate[]): WorkoutTemplate[] {
  return workouts.map((w) => ({
    ...w,
    exercises: (w.exercises.length > MIN_EXERCISES ? w.exercises.slice(0, -1) : w.exercises).map((e) => ({ ...e })),
  }));
}

/** Exercises of the focus groups first, each part in its own order; nothing removed. "Hele kroppen" changes nothing. */
function focusFirst(workouts: WorkoutTemplate[], focus: readonly string[], data: ContentData): WorkoutTemplate[] {
  if (focus.length === 0 || focus.includes("hele-kroppen")) return workouts.map((w) => ({ ...w, exercises: w.exercises.map((e) => ({ ...e })) }));
  const group = new Map<string, Exercise["group"]>(data.exercises.map((e) => [e.id, e.group]));
  const inFocus = (id: string) => focus.includes(group.get(id) ?? "");
  return workouts.map((w) => ({
    ...w,
    exercises: [
      ...w.exercises.filter((e) => inFocus(e.exerciseId)),
      ...w.exercises.filter((e) => !inFocus(e.exerciseId)),
    ].map((e) => ({ ...e })),
  }));
}

/**
 * The Workouts with the adaptations applied. The order the ids come in does not matter: focus
 * first, then shorter (so the shortened Workout drops a non-focus Exercise), then fewer sets.
 * An id this version does not know is ignored.
 */
export function applyAdaptations(
  ids: readonly string[],
  workouts: readonly WorkoutTemplate[],
  focus: readonly string[],
  data: ContentData,
): WorkoutTemplate[] {
  let result = workouts.map((w) => ({ ...w, exercises: w.exercises.map((e) => ({ ...e })) }));
  if (ids.includes(FOCUS_FIRST)) result = focusFirst(result, focus, data);
  if (ids.includes(SHORTER_WORKOUTS)) result = shorterWorkouts(result);
  if (ids.includes(FEWER_SETS)) result = fewerSets(result);
  return result;
}
