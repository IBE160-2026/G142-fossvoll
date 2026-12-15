// Shared by the e2e specs that run against the real backend (sync, sign-in): reading the app's
// IndexedDB, what the server holds for an account, and the usual first steps.
import { expect, type Page } from "@playwright/test";
import { finishOnboarding } from "./fixtures";
import { openExercise, startButton, startSession, tag, tagExercise, TAGS_A, waitForAppStart, waitForArrival } from "./room";
import { ui } from "./views";

/** Runs `fn` against the app's IndexedDB in the page (`fn` is serialised: it cannot use closures). */
export function idb<T, A = undefined>(page: Page, fn: (db: IDBDatabase, arg: A) => Promise<T>, arg?: A): Promise<T> {
  return page.evaluate(
    async ({ source, argument }) => {
      const open = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("reproute");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
      });
      try {
        return await (0, eval)(`(${source})`)(open, argument);
      } finally {
        open.close();
      }
    },
    { source: fn.toString(), argument: arg },
  );
}

export const deviceSetting = (page: Page, key: string) =>
  idb(
    page,
    (db, k: string) =>
      new Promise<unknown>((resolve, reject) => {
        const req = db.transaction("deviceSettings", "readonly").objectStore("deviceSettings").get(k);
        req.onsuccess = () => resolve(req.result?.value ?? null);
        req.onerror = () => reject(req.error);
      }),
    key,
  );

/** Writes a device setting straight into IndexedDB (reload the page afterwards: Dexie does not see it). */
export const setDeviceSettingRaw = (page: Page, key: string, value: unknown) =>
  idb(
    page,
    (db, [k, v]: [string, unknown]) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction("deviceSettings", "readwrite");
        tx.objectStore("deviceSettings").put({ key: k, value: v });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
    [key, value] as [string, unknown],
  );

/** How many outbox entries wait to be pushed: of one type, or of any when `type` is omitted. */
export const pending = (page: Page, type?: string) =>
  idb(
    page,
    (db, t: string | undefined) =>
      new Promise<number>((resolve, reject) => {
        const req = db.transaction("outbox", "readonly").objectStore("outbox").getAll();
        req.onsuccess = () => resolve(req.result.filter((e: { type: string }) => t === undefined || e.type === t).length);
        req.onerror = () => reject(req.error);
      }),
    type,
  );

/** How many Sets this device holds. */
export const localSets = (page: Page) =>
  idb(
    page,
    (db) =>
      new Promise<number>((resolve, reject) => {
        const req = db.transaction("sets", "readonly").objectStore("sets").count();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );

/** What the server holds for this account. */
export async function serverRecords(page: Page) {
  const token = (await deviceSetting(page, "authToken")) as string;
  const response = await page.request.get("/api/sync/pull?cursor=0&limit=500", {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.status()).toBe(200);
  return (await response.json()).records as { id: string; type: string; data: Record<string, unknown> }[];
}

/** A fresh install onboarded online with a real account, then Hjem with the first sync done. */
export async function signedUp(page: Page, address?: string) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await finishOnboarding(page, address);
  await expect.poll(() => deviceSetting(page, "lastSyncedAt"), { timeout: 15_000 }).not.toBeNull();
  await expect.poll(() => pending(page)).toBe(0);
}

/**
 * Starts a Session (or, with `resume`, goes back into the open one), walks to the bench and
 * logs `count` Sets of 60 kg.
 */
export async function logSets(page: Page, count: number, { resume = false }: { resume?: boolean } = {}) {
  if (resume) {
    await page.goto("/");
    await waitForAppStart(page);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
  } else {
    await startSession(page);
  }
  const bench = TAGS_A[0];
  await tag(page, bench).focus();
  await page.keyboard.press("Enter");
  await waitForArrival(page);
  await openExercise(page, tagExercise(bench));
  await page.getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true }).fill("60");
  const log = page.getByRole("button", { name: ui["logging.log"], exact: true });
  const held = await localSets(page);
  for (let n = 1; n <= count; n++) {
    await log.click();
    await expect.poll(() => localSets(page)).toBeGreaterThanOrEqual(held + n);
  }
}

/** What this device holds of an account's data, to compare two devices. */
export function snapshotOf(page: Page) {
  return idb(page, async (db) => {
    const all = (store: string) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const req = db.transaction(store, "readonly").objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    const [settings, splits, workouts, sets, events, looks, rooms] = await Promise.all(
      ["userSettings", "splits", "workouts", "sets", "events", "buddyLook", "roomColors"].map(all),
    );
    const ids = (rows: Record<string, unknown>[]) => rows.map((r) => String(r.id)).sort();
    return {
      activeSplitId: settings[0]?.activeSplitId ?? null,
      splits: ids(splits),
      workouts: ids(workouts),
      sets: ids(sets),
      events: events.map((e) => `${e.type}:${e.id}`).sort(),
      looks: ids(looks),
      rooms: ids(rooms),
    };
  });
}
