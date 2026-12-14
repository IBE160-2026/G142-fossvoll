// Story 6.2: sync, against the real backend and database. Plain Playwright `test` (a fresh
// install meets onboarding, and a real account is made with a unique email).
import { expect, test, type Page } from "@playwright/test";
import { finishOnboarding } from "./fixtures";
import { openExercise, startSession, tag, tagExercise, TAGS_A, waitForArrival } from "./room";
import { ui } from "./views";

const konto = (page: Page) => page.getByRole("region", { name: ui["innstillinger.konto.title"], exact: true });

/** Runs `fn` against the app's IndexedDB in the page (`fn` is serialised: it cannot use closures). */
function idb<T, A = undefined>(page: Page, fn: (db: IDBDatabase, arg: A) => Promise<T>, arg?: A): Promise<T> {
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

const deviceSetting = (page: Page, key: string) =>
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

/** How many outbox entries wait to be pushed: of one type, or of any when `type` is omitted. */
const pending = (page: Page, type?: string) =>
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

/** What the server holds for this account. */
async function serverRecords(page: Page) {
  const token = (await deviceSetting(page, "authToken")) as string;
  const response = await page.request.get("/api/sync/pull?cursor=0&limit=500", {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.status()).toBe(200);
  return (await response.json()).records as { id: string; type: string; data: Record<string, unknown> }[];
}

/** A fresh install onboarded online with a real account, then Hjem with the first sync done. */
async function signedUp(page: Page) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await finishOnboarding(page);
  await expect.poll(() => deviceSetting(page, "lastSyncedAt"), { timeout: 15_000 }).not.toBeNull();
  await expect.poll(() => pending(page)).toBe(0);
}

test.describe("sync against the real backend", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("Sets logged offline reach the server after the connection returns, none lost", async ({ page, context }) => {
    await signedUp(page);
    await startSession(page);
    await context.setOffline(true);

    const bench = TAGS_A[0];
    await tag(page, bench).focus();
    await page.keyboard.press("Enter");
    await waitForArrival(page);
    await openExercise(page, tagExercise(bench));
    await page.getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true }).fill("60");
    const log = page.getByRole("button", { name: ui["logging.log"], exact: true });
    await log.click();
    await expect.poll(() => pending(page, "Set")).toBe(1);
    await log.click();
    await expect.poll(() => pending(page, "Set")).toBe(2);

    // Nothing reached the server while offline.
    expect((await serverRecords(page)).filter((r) => r.type === "Set")).toHaveLength(0);

    await context.setOffline(false);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    const sets = (await serverRecords(page)).filter((r) => r.type === "Set");
    expect(sets).toHaveLength(2);
    expect(sets.map((s) => s.data.weightKg)).toEqual([60, 60]);
    // The Session's start was pushed too, and the cursor moved past what this device pulled back.
    expect((await serverRecords(page)).some((r) => r.type === "SessionStarted")).toBe(true);
    expect(Number(await deviceSetting(page, "syncCursor"))).toBeGreaterThan(0);
  });

  test("Konto shows the status: Synket kl. HH:MM online, Venter på nett offline, never announced", async ({ page, context }) => {
    await signedUp(page);
    await page.goto("/buddy/innstillinger");
    const line = konto(page).getByText(/^Synket kl\. \d{2}:\d{2}$/);
    await expect(line).toBeVisible();
    await context.setOffline(true);
    await expect(konto(page).getByText(ui["innstillinger.konto.waiting"], { exact: true })).toBeVisible();
    await expect(page.getByRole("status")).not.toContainText("Synket");
    await context.setOffline(false);
    await expect(line).toBeVisible();
  });

  test("records another device pushed are applied on open, with no outbox entry", async ({ page }) => {
    await signedUp(page);
    const token = (await deviceSetting(page, "authToken")) as string;
    const id = "0190aaaa-0000-7000-8000-00000000cafe";
    const pushed = await page.request.post("/api/sync/push", {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        records: [
          {
            id,
            type: "NudgeAnswer",
            schemaVersion: 1,
            updatedAt: "2026-12-14T08:00:00.000Z",
            deviceId: "other-device",
            deletedAt: null,
            data: { sessionId: "s", exerciseId: "exercise.squat-barbell", previousKg: 60, suggestedKg: 62.5, choice: "step" },
          },
        ],
      },
    });
    expect((await pushed.json()).results[0].status).toBe("stored");

    await page.reload(); // the app opens: a sync runs
    await expect
      .poll(() =>
        idb(
          page,
          (db, key: [string, string]) =>
            new Promise<unknown>((resolve, reject) => {
              const req = db.transaction("events", "readonly").objectStore("events").get(key);
              req.onsuccess = () => resolve(req.result?.deviceId ?? null);
              req.onerror = () => reject(req.error);
            }),
          ["NudgeAnswer", id],
        ),
      )
      .toBe("other-device");
    expect(await pending(page, "NudgeAnswer")).toBe(0);
  });
});
