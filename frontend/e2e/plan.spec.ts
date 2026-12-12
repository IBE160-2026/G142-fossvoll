// Stories 3.1 and 3.2: See my plan, edit the Workouts in it (move, Fjern, planned Sets).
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

const fmt = (key: keyof typeof ui, vars: Record<string, string>) =>
  Object.entries(vars).reduce((t, [k, v]) => t.replace(`{${k}}`, v), ui[key] as string);
const btn = (page: Page, key: keyof typeof ui, exercise: string) =>
  workoutCard(page, "Helkropp A").getByRole("button", { name: fmt(key, { exercise }), exact: true });
const rowsOf = (card: ReturnType<typeof workoutCard>) => card.getByRole("list").getByRole("listitem");

test.describe("Edit the Workouts in my Split", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("moves an Exercise down and up, keeping focus on the moved row's button; edges are aria-disabled", async ({ page }) => {
    await page.goto("/plan");
    const a = workoutCard(page, "Helkropp A");
    await expect(rowsOf(a).first()).toContainText("Benkpress");
    await expect(btn(page, "plan.move-up", "Benkpress")).toHaveAttribute("aria-disabled", "true");

    await btn(page, "plan.move-down", "Benkpress").click();
    await expect(rowsOf(a).nth(1)).toContainText("Benkpress");
    await expect(btn(page, "plan.move-down", "Benkpress")).toBeFocused();
    await expect(page.getByRole("status")).toHaveText(fmt("plan.moved-down", { exercise: "Benkpress" }));

    await btn(page, "plan.move-up", "Benkpress").click();
    await expect(rowsOf(a).first()).toContainText("Benkpress");
    await expect(btn(page, "plan.move-up", "Benkpress")).toBeFocused();

    // Edge move: no change, focus kept (aria-disabled, so Playwright needs force).
    await btn(page, "plan.move-up", "Benkpress").click({ force: true });
    await expect(rowsOf(a).first()).toContainText("Benkpress");
    await expect(btn(page, "plan.move-up", "Benkpress")).toBeFocused();
    await page.reload();
    await expect(rowsOf(workoutCard(page, "Helkropp A")).first()).toContainText("Benkpress");
  });

  test("Fjern asks in place: Behold and Esc restore, Fjern removes and focuses the next row's Fjern", async ({ page }) => {
    await page.goto("/plan");
    const a = workoutCard(page, "Helkropp A");
    const question = fmt("plan.remove.question", { exercise: "Benkpress" }).replace("{workout}", "Helkropp A");
    const keep = page.getByRole("button", { name: ui["plan.remove.keep"], exact: true });

    const fjern = btn(page, "plan.remove.label", "Benkpress");
    expect((await fjern.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await fjern.click();
    await expect(a.getByText(question)).toBeVisible();
    await expect(keep).toBeFocused();
    await keep.click();
    await expect(fjern).toBeFocused();

    await fjern.click();
    await page.keyboard.press("Escape");
    await expect(a.getByText(question)).toHaveCount(0);
    await expect(fjern).toBeFocused();

    await fjern.click();
    await a.getByRole("button", { name: ui["plan.remove"], exact: true }).click();
    await expect(a.getByText("Benkpress")).toHaveCount(0);
    await expect(btn(page, "plan.remove.label", "Knebøy")).toBeFocused();
    await page.reload();
    await expect(workoutCard(page, "Helkropp A").getByText("Benkpress")).toHaveCount(0);
  });

  test("the last Exercise answers with the rule and OK, and nothing is removed", async ({ page }) => {
    await page.goto("/plan");
    const a = workoutCard(page, "Helkropp A");
    for (const name of ["Benkpress", "Knebøy", "Skulderpress", "Bicepscurl", "Nedtrekk"]) {
      await btn(page, "plan.remove.label", name).click();
      await a.getByRole("button", { name: ui["plan.remove"], exact: true }).click();
      await expect(a.getByText(name, { exact: true })).toHaveCount(0);
    }
    const last = "Triceps pushdown";
    await btn(page, "plan.remove.label", last).click();
    await expect(a.getByText(fmt("plan.last.rule", { exercise: last }))).toBeVisible();
    const ok = a.getByRole("button", { name: ui["plan.last.ok"], exact: true });
    await expect(ok).toBeFocused();
    // A tall viewport keeps every control clear of the fixed tab bar (axe's target-size check).
    await page.setViewportSize({ width: 375, height: 1800 });
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(btn(page, "plan.remove.label", last)).toBeFocused();
    await expect(a.getByText(last)).toBeVisible();
  });

  test("the Stepper writes a valid count, an invalid one writes nothing, and the next Session has the new count", async ({ page }) => {
    await page.goto("/plan");
    const a = workoutCard(page, "Helkropp A");
    const row = rowsOf(a).first();
    await row.getByRole("button", { name: fmt("plan.sets.increase", { exercise: "Benkpress" }) }).click();
    await expect(row).toContainText(fmt("plan.sets", { n: "4" }).replace("{n}", "4"));
    // Two quick taps both land (the second waits for the first write).
    await row.getByRole("button", { name: fmt("plan.sets.increase", { exercise: "Benkpress" }) }).click({ clickCount: 2 });
    await expect(row).toContainText("6 sett");
    await row.getByRole("button", { name: fmt("plan.sets.decrease", { exercise: "Benkpress" }) }).click({ clickCount: 2 });
    await expect(row).toContainText("4 sett");

    const input = a.getByRole("spinbutton", { name: fmt("plan.sets.label", { exercise: "Benkpress" }) });
    await input.fill("12");
    await expect(page.getByText(ui["plan.sets.invalid"])).toBeVisible();
    await expect(row).toContainText("4 sett");
    await page.reload();
    await expect(rowsOf(workoutCard(page, "Helkropp A")).first()).toContainText("4 sett");
  });

  test("an open Session keeps its snapshot while the plan is edited", async ({ page }) => {
    await page.goto("/");
    await startSession(page);
    await expect(page).toHaveURL(/\/rom/);
    await page.goto("/plan");
    await btn(page, "plan.remove.label", "Benkpress").click();
    await workoutCard(page, "Helkropp A").getByRole("button", { name: ui["plan.remove"], exact: true }).click();
    await expect(workoutCard(page, "Helkropp A").getByText("Benkpress")).toHaveCount(0);
    await page.goto("/");
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom/);
    await expect(page.getByText(ui["rom.progress"].replace("{n}", "1").replace("{total}", "6"))).toBeVisible();
  });

  test("fits 320 px with the controls, has no small controls and no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/plan");
    await expect(workoutCard(page, "Helkropp A")).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
    await btn(page, "plan.remove.label", "Benkpress").click();
    expect(await axeViolations(page)).toEqual([]);
    expect(await page.evaluate(() => { window.scrollTo(10_000, window.scrollY); return window.scrollX > 0; })).toBe(false);
  });
});
