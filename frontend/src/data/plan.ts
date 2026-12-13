import { useLiveQuery } from "dexie-react-hooks";
import { v7 as uuidv7 } from "uuid";
import { content, SEED_SPLIT_ID } from "@/content";
import { db, OWN_WORKOUT_SPLIT_ID, type Split, type UserSettings, type Workout, type WorkoutExercise } from "./db";
import { appendEvent } from "./events";
import { recordData, writeEditable } from "./records";
import { validOwnWorkoutName } from "@/rules/workout-edit";
import { updateUserSettings, USER_SETTINGS_ID } from "./user-settings";

/** What `createSplit` writes: the content template id and its Workouts (adapted or not). */
export interface NewSplit {
  templateId: string;
  workouts: { templateId: string; exercises: WorkoutExercise[] }[];
}

/**
 * Writes a chosen Split in one `rw` transaction: the Split, its Workouts (in order), the
 * `SplitChosen` event and `user-settings.activeSplitId`, each with its outbox entry. All or
 * nothing. Runs only while `activeSplitId` is unset (checked inside the transaction, so a
 * double tap or two tabs write once). Resolves to the active Split's id.
 */
export async function createSplit(split: NewSplit): Promise<string> {
  return writeSplit(split, false);
}

/**
 * "Endre mål": writes a new Split like `createSplit` and makes it the active one, also when one
 * is active. The old Split, its Workouts, Sessions and Sets stay as they are (history is never
 * touched); own Workouts are not tied to a Split. All or nothing. Resolves to the new Split's id.
 */
export async function changeSplit(split: NewSplit): Promise<string> {
  return writeSplit(split, true);
}

async function writeSplit(split: NewSplit, replace: boolean): Promise<string> {
  if (split.workouts.length === 0 || split.workouts.some((w) => w.exercises.length === 0)) {
    throw new Error("A Split needs Workouts with at least one Exercise each");
  }
  return db.transaction(
    "rw",
    [db.userSettings, db.splits, db.workouts, db.events, db.outbox, db.deviceSettings],
    async () => {
      const settings = await db.userSettings.get(USER_SETTINGS_ID);
      if (!replace && settings?.activeSplitId) return settings.activeSplitId;

      const splitId = uuidv7();
      await writeEditable<Split>({
        table: db.splits,
        type: "Split",
        id: splitId,
        build: () => ({ templateId: split.templateId }),
      });
      for (const [position, workout] of split.workouts.entries()) {
        await writeEditable<Workout>({
          table: db.workouts,
          type: "Workout",
          id: uuidv7(),
          build: () => ({
            splitId,
            templateId: workout.templateId,
            position,
            exercises: workout.exercises.map(({ exerciseId, plannedSets }) => ({ exerciseId, plannedSets })),
          }),
        });
      }
      // The event after the records it references, so the outbox never points ahead.
      await appendEvent("SplitChosen", { splitId, templateId: split.templateId });
      await updateUserSettings({ activeSplitId: splitId });
      return splitId;
    },
  );
}

/** Seeds the Story 1.4 plan "Helkropp A/B" unchanged (used by data tests; onboarding no longer seeds). */
export async function ensureSeedPlan(): Promise<string> {
  const template = content.splits.find((s) => s.id === SEED_SPLIT_ID);
  if (!template) throw new Error(`Seed split ${SEED_SPLIT_ID} is missing from content`);
  return createSplit({
    templateId: template.id,
    workouts: template.workouts.map((w) => ({ templateId: w.id, exercises: w.exercises })),
  });
}

/**
 * Edits a Workout's Exercises: `update` gets the current list (read inside the write
 * transaction, so edits never overwrite each other) and returns the next one. A Workout
 * record write (last-write-wins, with its outbox entry). Throws, writing nothing, when the
 * Workout is missing or gone, or the result would be empty. An unchanged list writes nothing.
 */
export async function updateWorkoutExercises(
  workoutId: string,
  update: (current: readonly WorkoutExercise[]) => WorkoutExercise[],
): Promise<void> {
  await writeEditable<Workout>({
    table: db.workouts,
    type: "Workout",
    id: workoutId,
    build: (prev) => {
      if (!prev || prev.deletedAt !== null) throw new Error(`Workout ${workoutId} does not exist`);
      const next = update(prev.exercises).map(({ exerciseId, plannedSets }) => ({ exerciseId, plannedSets }));
      if (next.length === 0) throw new Error("A Workout needs at least one Exercise");
      const same =
        next.length === prev.exercises.length &&
        next.every((e, i) => e.exerciseId === prev.exercises[i].exerciseId && e.plannedSets === prev.exercises[i].plannedSets);
      if (same) return undefined;
      return { ...recordData(prev), exercises: next };
    },
  });
}

/**
 * Saves an own Workout (outside any Split): a new UUIDv7 Workout record with its outbox entry.
 * Throws, writing nothing, on an empty or too long name or no Exercise. Resolves to its id.
 */
export async function createOwnWorkout(input: {
  name: string;
  exercises: readonly WorkoutExercise[];
}): Promise<string> {
  const name = validOwnWorkoutName(input.name);
  if (name === null) throw new Error("An own Workout needs a name of 1-40 characters");
  if (input.exercises.length === 0) throw new Error("A Workout needs at least one Exercise");
  const id = uuidv7();
  await writeEditable<Workout>({
    table: db.workouts,
    type: "Workout",
    id,
    build: () => ({
      splitId: OWN_WORKOUT_SPLIT_ID,
      templateId: "",
      name,
      position: 0,
      exercises: input.exercises.map(({ exerciseId, plannedSets }) => ({ exerciseId, plannedSets })),
    }),
  });
  return id;
}

/** The active plan: settings, the active Split and its live Workouts in position order. */
export interface Plan {
  settings: UserSettings;
  split: Split;
  workouts: Workout[];
  /** The User's own Workouts (outside the rotation), oldest first. */
  ownWorkouts: Workout[];
}

/** Reads the active plan; `null` before it is seeded (or when its Split is gone). */
export async function loadPlan(): Promise<Plan | null> {
  return db.transaction("r", db.userSettings, db.splits, db.workouts, async () => {
    const settings = await db.userSettings.get(USER_SETTINGS_ID);
    const splitId = settings?.activeSplitId;
    if (!settings || !splitId) return null;
    const split = await db.splits.get(splitId);
    if (!split || split.deletedAt !== null) return null;
    const workouts = await db.workouts.where("splitId").equals(splitId).toArray();
    const own = await db.workouts.where("splitId").equals(OWN_WORKOUT_SPLIT_ID).toArray();
    return {
      settings,
      split,
      workouts: workouts.filter((w) => w.deletedAt === null).sort((a, b) => a.position - b.position),
      ownWorkouts: own
        .filter((w) => w.deletedAt === null)
        .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id)),
    };
  });
}

/**
 * Live active plan: `undefined` while loading, `null` before the seed (or when the local
 * store is unreadable), so it never throws during render.
 */
export function usePlan(): Plan | null | undefined {
  return useLiveQuery(async () => {
    try {
      return await loadPlan();
    } catch {
      return null;
    }
  }, []);
}
