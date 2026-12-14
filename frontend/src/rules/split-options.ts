// The Split options Step 6 offers: 2–3 templates ranked for the User's latest goal and adapted
// to their Equipment. Pure: no React, no Dexie, no AI. `rules/` imports only `content/` types.
import type { Content, Exercise, WorkoutTemplate } from "@/content";

/** What the selector reads from the latest goal. */
export interface SplitGoal {
  /** Focus ids (`FOCUSES`); "hele-kroppen" rewards a template that covers most groups. */
  focus: readonly string[];
  /** Whole Workouts a week; missing counts as 3. */
  weeklyGoal?: number;
  /** Ticked Equipment ids; none ticked means no filter. */
  equipment?: readonly string[];
}

/** One option card: a template with its Workouts adapted to the Equipment. */
export interface SplitOption {
  templateId: string;
  name: string;
  perWeek: number;
  /** In rotation order; never empty, each with at least one Exercise. */
  workouts: WorkoutTemplate[];
  /** Adaptation ids the AI added (Story 6.5), already applied to `workouts`; unset for a rule-made option. */
  adaptations?: string[];
  /** A reviewed `plan-why` line id the AI attached; unset when none. */
  whyId?: string;
}

type ContentData = Pick<Content, "exercises" | "splits">;

const DEFAULT_WEEKLY_GOAL = 3;
const MAX_OPTIONS = 3;
const MIN_OPTIONS = 2;
/** A goal of 1–3 never gets a template with more Workouts a week than 3. */
const LOW_GOAL_CAP = 3;
const FULL_BODY_GROUPS = 5;
export const DEFAULT_PLANNED_SETS = 3;

/** Whether an Exercise can be done with the ticked Equipment (none ticked: always). */
export function isEligible(exercise: Pick<Exercise, "equipmentId">, equipment: readonly string[] | undefined): boolean {
  return !equipment || equipment.length === 0 || equipment.includes(exercise.equipmentId);
}

/**
 * Exercises that fit the Equipment and are not in `taken`, in content order (what "Legg til"
 * lists).
 */
export function eligibleExercises(
  taken: readonly string[],
  equipment: readonly string[] | undefined,
  data: Pick<Content, "exercises">,
): Exercise[] {
  return data.exercises.filter((e) => !taken.includes(e.id) && isEligible(e, equipment));
}

/** A Workout with each Exercise kept, swapped for an eligible one of its group, or dropped. */
function adaptWorkout(
  workout: WorkoutTemplate,
  equipment: readonly string[] | undefined,
  data: Pick<Content, "exercises">,
): WorkoutTemplate {
  const byId = new Map(data.exercises.map((e) => [e.id, e]));
  const used = new Set(workout.exercises.map((e) => e.exerciseId));
  const exercises: WorkoutTemplate["exercises"] = [];
  for (const planned of workout.exercises) {
    const exercise = byId.get(planned.exerciseId);
    if (!exercise) continue;
    if (isEligible(exercise, equipment)) {
      exercises.push({ ...planned });
      continue;
    }
    const swap = data.exercises.find((e) => e.group === exercise.group && !used.has(e.id) && isEligible(e, equipment));
    if (swap) {
      used.add(swap.id);
      exercises.push({ exerciseId: swap.id, plannedSets: planned.plannedSets });
    }
  }
  return { ...workout, exercises };
}

function groupsOf(workouts: readonly WorkoutTemplate[], data: Pick<Content, "exercises">): Set<string> {
  const byId = new Map(data.exercises.map((e) => [e.id, e.group]));
  const groups = new Set<string>();
  for (const w of workouts) for (const e of w.exercises) groups.add(byId.get(e.exerciseId) ?? "");
  groups.delete("");
  return groups;
}

/** How many of the User's focus areas the template trains. */
function focusOverlap(focus: readonly string[], workouts: readonly WorkoutTemplate[], data: Pick<Content, "exercises">): number {
  const groups = groupsOf(workouts, data);
  let overlap = 0;
  for (const f of focus) {
    if (f === "hele-kroppen") overlap += groups.size >= FULL_BODY_GROUPS ? 1 : 0;
    else if (groups.has(f)) overlap += 1;
  }
  return overlap;
}

/**
 * The 2–3 Split options for a goal, best first. Ranking: Workouts a week closest to the Weekly
 * Goal (no goal counts as 3; a goal of 1–3 never gets more than 3 a week), then focus overlap,
 * then content order. Each template is adapted to the Equipment by swapping in eligible
 * Exercises of the same group; one with no swap is dropped, and a template that would leave a
 * Workout empty is skipped. With fewer than 2 left, the remaining templates fill in as they
 * are (the Equipment filter ignored), so options always exist.
 */
export function splitOptions(goal: SplitGoal, data: ContentData): SplitOption[] {
  const weekly = goal.weeklyGoal ?? DEFAULT_WEEKLY_GOAL;
  const equipment = goal.equipment && goal.equipment.length > 0 ? goal.equipment : undefined;

  const ranked = data.splits
    .map((template, order) => ({ template, order }))
    .filter(({ template }) => weekly > LOW_GOAL_CAP || template.workouts.length <= LOW_GOAL_CAP)
    .map(({ template, order }) => ({
      template,
      order,
      distance: Math.abs(template.workouts.length - weekly),
      overlap: focusOverlap(goal.focus, template.workouts, data),
    }))
    .sort((a, b) => a.distance - b.distance || b.overlap - a.overlap || a.order - b.order);

  const toOption = (template: (typeof ranked)[number]["template"], workouts: WorkoutTemplate[]): SplitOption => ({
    templateId: template.id,
    name: template.name,
    perWeek: template.workouts.length,
    workouts,
  });

  const options: SplitOption[] = [];
  const skipped: typeof ranked = [];
  for (const entry of ranked) {
    const workouts = entry.template.workouts.map((w) => adaptWorkout(w, equipment, data));
    if (workouts.every((w) => w.exercises.length > 0)) {
      if (options.length < MAX_OPTIONS) options.push(toOption(entry.template, workouts));
    } else {
      skipped.push(entry);
    }
  }
  for (const entry of skipped) {
    if (options.length >= MIN_OPTIONS) break;
    options.push(toOption(entry.template, entry.template.workouts.map((w) => ({ ...w, exercises: w.exercises.map((e) => ({ ...e })) }))));
  }
  return options;
}
