// Story 6.2: sync, against the real backend and database. Plain Playwright `test` (a fresh
// install meets onboarding, and a real account is made with a unique email).
import { expect, test, type Page } from "@playwright/test";
import { deviceSetting, idb, pending, serverRecords, signedUp } from "./account-flows";
import { openExercise, startSession, tag, tagExercise, TAGS_A, waitForArrival } from "./room";
import { ui } from "./views";

const konto = (page: Page) => page.getByRole("region", { name: ui["innstillinger.konto.title"], exact: true });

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
