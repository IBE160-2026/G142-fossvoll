import { useLiveQuery } from "dexie-react-hooks";
import { v7 as uuidv7 } from "uuid";
import { content, SEED_SPLIT_ID } from "@/content";
import { db, type Split, type UserSettings, type Workout } from "./db";
import { appendEvent } from "./events";
import { writeEditable } from "./records";
import { updateUserSettings, USER_SETTINGS_ID } from "./user-settings";

/**
 * Seeds the temporary plan "Helkropp A/B" on first start, in one `rw` transaction: the
 * Split, its Workouts, the `SplitChosen` event and `user-settings.activeSplitId`, each with
 * its outbox entry. All or nothing. Runs only while `activeSplitId` is unset (checked
 * inside the transaction, so two tabs starting together seed once). Resolves to the
 * active Split's id.
 */
export async function ensureSeedPlan(): Promise<string> {
  const template = content.splits.find((s) => s.id === SEED_SPLIT_ID);
  if (!template) throw new Error(`Seed split ${SEED_SPLIT_ID} is missing from content`);

  return db.transaction(
    "rw",
    [db.userSettings, db.splits, db.workouts, db.events, db.outbox, db.deviceSettings],
    async () => {
      const settings = await db.userSettings.get(USER_SETTINGS_ID);
      if (settings?.activeSplitId) return settings.activeSplitId;

      const splitId = uuidv7();
      await writeEditable<Split>({
        table: db.splits,
        type: "Split",
        id: splitId,
        build: () => ({ templateId: template.id }),
      });
      for (const [position, workout] of template.workouts.entries()) {
        await writeEditable<Workout>({
          table: db.workouts,
          type: "Workout",
          id: uuidv7(),
          build: () => ({
            splitId,
            templateId: workout.id,
            position,
            exercises: workout.exercises.map(({ exerciseId, plannedSets }) => ({ exerciseId, plannedSets })),
          }),
        });
      }
      // The event after the records it references, so the outbox never points ahead.
      await appendEvent("SplitChosen", { splitId, templateId: template.id });
      await updateUserSettings({ activeSplitId: splitId });
      return splitId;
    },
  );
}

/** The active plan: settings, the active Split and its live Workouts in position order. */
export interface Plan {
  settings: UserSettings;
  split: Split;
  workouts: Workout[];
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
    return {
      settings,
      split,
      workouts: workouts.filter((w) => w.deletedAt === null).sort((a, b) => a.position - b.position),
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
