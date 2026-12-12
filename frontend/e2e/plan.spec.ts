// Story 3.1: See my plan (read-only Plan view, empty state, START ØKT with no Workout).
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import buddy from "../../content/buddy.nb.json" with { type: "json" };
import { backButton, EXERCISES_A, seedSets, startButton, startSession } from "./room";
import { axeViolations, smallControls, ui } from "./views";

const PLAN_EMPTY = buddy.lines.find((l) => l.category === "plan-empty")!.text;

const h1 = (page: Page) => page.getByRole("heading", { level: 1, name: ui["screen.plan.title"] });
const workoutCard = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

/** Removes `activeSplitId` from the settings straight in IndexedDB (a device with no Split chosen). */
const clearActiveSplit = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("userSettings", "readwrite");
          const store = tx.objectStore("userSettings");
          const get = store.get("user-settings");
          get.onsuccess = () => {
            const settings = get.result;
            delete settings.activeSplitId;
            store.put(settings);
          };
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

test.describe("Plan on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("shows the Split, Endre mål (disabled), Workouts with Exercise rows, Neste on Helkropp A and Dine økter", async ({
    page,
  }) => {
    await page.goto("/plan");
    await expect(h1(page)).toBeVisible();
    await expect(page.getByText("Helkropp A/B", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: ui["plan.change-goals"], exact: true })).toBeDisabled();

    const a = workoutCard(page, "Helkropp A");
    const b = workoutCard(page, "Helkropp B");
    await expect(a).toBeVisible();
    await expect(b).toBeVisible();
    await expect(a.getByRole("listitem").first()).toContainText(/sett/);
    await expect(a.getByText(ui["plan.next.sr"])).toHaveCount(1);
    await expect(b.getByText(ui["plan.next.sr"])).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: ui["plan.own.heading"] })).toBeVisible();
    await expect(page.getByText(ui["plan.own.empty"])).toBeVisible();
  });

  test("never offers a start action", async ({ page }) => {
    await page.goto("/plan");
    await expect(workoutCard(page, "Helkropp A")).toBeVisible();
    await expect(page.getByRole("main").getByRole("button", { name: new RegExp(ui["hjem.start"], "i") })).toHaveCount(0);
    await expect(page.getByRole("main").getByRole("link")).toHaveCount(0);
  });

  test("after Helkropp A is finished with a Set, Helkropp B is Neste", async ({ page }) => {
    await page.goto("/");
    await startSession(page);
    await seedSets(page, EXERCISES_A.map((id) => [id, 3] as const));
    await page.reload();
    await backButton(page).click();
    await page.locator(".finish-skip").click();
    await page.getByRole("button", { name: new RegExp(`^${ui["finish.done"]}$`, "i") }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/plan");
    await expect(workoutCard(page, "Helkropp B").getByText(ui["plan.next.sr"])).toHaveCount(1);
    await expect(workoutCard(page, "Helkropp A").getByText(ui["plan.next.sr"])).toHaveCount(0);
  });

  test("fits 320 px, has no small controls and no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/plan");
    await expect(workoutCard(page, "Helkropp A")).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });

  test("with no Split chosen Buddy asks 'Skal vi lage en plan?' and Endre mål shows; START ØKT on Hjem opens Plan", async ({
    page,
  }) => {
    await page.goto("/");
    await clearActiveSplit(page);
    await page.reload();
    await expect(startButton(page)).toBeVisible();
    await startButton(page).click();
    await expect(page).toHaveURL(/\/plan$/);
    await expect(page.getByText(PLAN_EMPTY, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: ui["plan.change-goals"], exact: true })).toBeDisabled();
    expect(await axeViolations(page)).toEqual([]);
  });
});
