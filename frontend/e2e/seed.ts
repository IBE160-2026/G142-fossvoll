import type { Page } from "@playwright/test";
import { isoWeek } from "../src/rules/iso-week";
import { addDays, mondayOf } from "../src/rules/streak";

const pad = (n: number) => String(n).padStart(2, "0");
export const now = new Date();
export const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
/** The Monday `weeksAgo` Weeks before this Week's. */
export const monday = (weeksAgo: number) => addDays(mondayOf(TODAY), -7 * weeksAgo);
export const weekNo = (weeksAgo: number) => Number(isoWeek(monday(weeksAgo)).slice(6));

/**
 * Backdates the sign-up (the first GoalChange) to `weeksBack` Weeks ago and writes one
 * finished Session per date (loggedSetCount 3), straight into IndexedDB; then reloads.
 */
export async function seed(page: Page, weeksBack: number, dates: readonly string[], loggedSetCount = 3) {
  const signUpWeek = isoWeek(monday(weeksBack));
  await page.evaluate(
    ({ signUpWeek, dates, loggedSetCount }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("events", "readwrite");
          const store = tx.objectStore("events");
          const all = store.getAll();
          all.onsuccess = () => {
            for (const e of all.result.filter((x: { type: string }) => x.type === "GoalChange")) {
              store.put({ ...e, data: { ...e.data, effectiveFromWeek: signUpWeek } });
            }
            dates.forEach((date, i) => {
              const id = `0190${String(i).padStart(4, "0")}-0000-7000-8000-${String(i).padStart(12, "0")}`;
              const at = `${date}T10:00:00.000Z`;
              const base = { id, deviceId: "e2e", schemaVersion: 1 };
              store.add({
                ...base,
                type: "SessionStarted",
                occurredAt: at,
                data: { workoutId: "w", templateId: "workout.full-body-a", source: "rotation", localStartDate: date, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, exercises: [] },
              });
              store.add({ ...base, type: "SessionFinished", occurredAt: at, data: { loggedSetCount, finishedAt: at } });
            });
          };
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { signUpWeek, dates, loggedSetCount },
  );
  await page.reload();
  // Hjem is ready once the next Workout shows: START ØKT does nothing before the plan and the Sessions load.
  await page.getByText(/^Neste: /).waitFor();
}

/** Three Sessions on three days of a past Week: its goal (3) is met. */
export const metWeek = (weeksAgo: number) => [0, 1, 2].map((d) => addDays(monday(weeksAgo), d));


/** One Set to seed: the date it was logged (local, YYYY-MM-DD), its Exercise and weight. */
export interface SeedSet {
  date: string;
  exerciseId: string;
  kg: number;
}

/** Writes Sets straight into IndexedDB (a made-up Session id; the charts read Sets alone); reloads. */
export async function seedWeights(page: Page, sets: readonly SeedSet[]) {
  await page.evaluate(
    (sets) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("sets", "readwrite");
          const store = tx.objectStore("sets");
          sets.forEach((s, i) => {
            const at = `${s.date}T10:00:00.000Z`;
            store.add({
              id: `0190${String(i).padStart(4, "0")}-0000-7000-8000-${String(i + 5000).padStart(12, "0")}`,
              sessionId: "chart-seed",
              exerciseId: s.exerciseId,
              weightKg: s.kg,
              reps: 8,
              loggedAt: at,
              updatedAt: at,
              deviceId: "e2e",
              deletedAt: null,
              schemaVersion: 1,
            });
          });
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    sets,
  );
  await page.reload();
}

/** The id `seed` gives its `index`-th Session. */
export const sessionId = (index: number) => `0190${String(index).padStart(4, "0")}-0000-7000-8000-${String(index).padStart(12, "0")}`;

/** Writes Sets into the `index`-th Session `seed` made (oldest first, all logged that Session's day); reloads. */
export async function seedSessionSets(page: Page, index: number, sets: readonly { exerciseId: string; kg: number; reps: number; effort?: unknown }[]) {
  await page.evaluate(
    ({ id, index, sets }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("sets", "readwrite");
          const store = tx.objectStore("sets");
          sets.forEach((s, i) => {
            const at = new Date(Date.now() - (sets.length - i) * 1000).toISOString();
            store.add({
              id: `0190${String(index).padStart(4, "0")}-0001-7000-8000-${String(i).padStart(12, "0")}`,
              sessionId: id,
              exerciseId: s.exerciseId,
              weightKg: s.kg,
              reps: s.reps,
              ...(s.effort ? { effort: s.effort } : {}),
              loggedAt: at,
              updatedAt: at,
              deviceId: "e2e",
              deletedAt: null,
              schemaVersion: 1,
            });
          });
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { id: sessionId(index), index, sets },
  );
  await page.reload();
}
