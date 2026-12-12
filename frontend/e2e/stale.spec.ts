// Story 1.11: stale Sessions (AD-18) and the zero-Set finish.
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import {
  buddy,
  openSessionId,
  seedSets,
  startButton,
  startSession,
  waitForAppStart,
  EXERCISES_A,
} from "./room";
import { axeViolations, ui } from "./views";

const HOUR = 3600_000;
const staleDialog = (page: Page) => page.getByRole("dialog", { name: ui["hjem.stale.question"] });
const NEXT_B = ui["hjem.next"].replace("{workout}", "Helkropp B");

/** Moves every event and Set timestamp back by `ms`, as if the Session had been left that long. */
async function ageEverything(page: Page, ms: number) {
  await page.evaluate(
    (ms) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["events", "sets"], "readwrite");
          const back = (iso: string) => new Date(Date.parse(iso) - ms).toISOString();
          const events = tx.objectStore("events");
          events.getAll().onsuccess = (e) => {
            for (const ev of (e.target as IDBRequest).result) {
              if (ev.type !== "SessionStarted") continue;
              ev.occurredAt = back(ev.occurredAt);
              events.put(ev);
            }
          };
          const sets = tx.objectStore("sets");
          sets.getAll().onsuccess = (e) => {
            for (const s of (e.target as IDBRequest).result) {
              s.loggedAt = back(s.loggedAt);
              s.updatedAt = back(s.updatedAt);
              sets.put(s);
            }
          };
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    ms,
  );
}

const finishedCount = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ id: string; loggedSetCount: number }[]>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const request = open.result.transaction("events", "readonly").objectStore("events").getAll();
          request.onsuccess = () => {
            open.result.close();
            resolve(
              (request.result as { id: string; type: string; data: { loggedSetCount: number } }[])
                .filter((e) => e.type === "SessionFinished")
                .map((e) => ({ id: e.id, loggedSetCount: e.data.loggedSetCount })),
            );
          };
          request.onerror = () => reject(request.error);
        };
      }),
  );

async function sessionWithSets(page: Page) {
  await startSession(page);
  await seedSets(page, [[EXERCISES_A[0], 3]]);
}

test.describe("stale Sessions", () => {
  test("stale with Sets: dialog, Fortsett returns to the room, nothing written", async ({ page }) => {
    await sessionWithSets(page);
    await ageEverything(page, 5 * HOUR);
    await page.goto("/");
    await waitForAppStart(page);
    await expect(staleDialog(page)).toBeVisible();
    await expect(page.getByRole("button", { name: ui["hjem.stale.continue"] })).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole("button", { name: ui["hjem.stale.continue"] }).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(buddy(page)).toBeVisible();
    expect(await finishedCount(page)).toEqual([]);
  });

  test("Avslutt og lagre runs the normal finish with the celebration", async ({ page }) => {
    await sessionWithSets(page);
    const id = await openSessionId(page);
    await ageEverything(page, 5 * HOUR);
    await page.goto("/");
    await waitForAppStart(page);
    await page.getByRole("button", { name: ui["hjem.stale.finish"] }).click();
    await expect(page.getByRole("heading", { level: 1, name: /^Økt fullført!/ })).toBeVisible({ timeout: 10_000 });
    expect(await finishedCount(page)).toEqual([{ id, loggedSetCount: 3 }]);
    await page.getByRole("button", { name: new RegExp(`^${ui["finish.done"]}$`, "i") }).click();
    await expect(page.getByText(NEXT_B, { exact: true })).toBeVisible();
  });

  test("stale with 0 Sets: closed silently, same Workout offered", async ({ page }) => {
    await startSession(page);
    const id = await openSessionId(page);
    await ageEverything(page, 5 * HOUR);
    await page.goto("/");
    await waitForAppStart(page);
    await expect.poll(() => finishedCount(page)).toEqual([{ id, loggedSetCount: 0 }]);
    await expect(staleDialog(page)).toHaveCount(0);
    await expect(page.getByText(ui["hjem.next"].replace("{workout}", "Helkropp A"), { exact: true })).toBeVisible();
  });

  test("within 4 h: no dialog, START ØKT returns to the same Session", async ({ page }) => {
    await sessionWithSets(page);
    await ageEverything(page, 3 * HOUR);
    await page.goto("/");
    await waitForAppStart(page);
    await expect(staleDialog(page)).toHaveCount(0);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    expect(await finishedCount(page)).toEqual([]);
  });
});
