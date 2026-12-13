// Stories 3.1, 3.2 and 3.6 (Endre mål): See my plan, edit the Workouts in it (move, Fjern, planned Sets).
import { expect, type Page } from "@playwright/test";
import { answerReality, test } from "./fixtures";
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

  test("shows the Split, Endre mål, Workouts with Exercise rows, Neste on Helkropp A and Dine økter", async ({
    page,
  }) => {
    await page.goto("/plan");
    await expect(h1(page)).toBeVisible();
    await expect(page.getByText("Helkropp A/B", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: ui["plan.change-goals"], exact: true })).toBeEnabled();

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
    await expect(page.getByRole("button", { name: ui["plan.change-goals"], exact: true })).toBeEnabled();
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

// Story 3.3: Add Exercises from the library.
const addButton = (page: Page, workout = "Helkropp A") =>
  workoutCard(page, workout).getByRole("button", { name: fmt("plan.add.label", { workout }), exact: true });
const sheet = (page: Page) => page.getByRole("dialog", { name: fmt("library.title", { workout: "Helkropp A" }) });
const addIn = (page: Page, exercise: string) =>
  sheet(page).getByRole("button", { name: fmt("library.add.item", { exercise }), exact: true });

test.describe("Add Exercises from the library", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("opens with focus on the title, lists everything, and Esc closes and restores focus", async ({ page }) => {
    await page.goto("/plan");
    await addButton(page).click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page).getByRole("heading", { name: fmt("library.title", { workout: "Helkropp A" }) })).toBeFocused();
    await expect(sheet(page).getByRole("searchbox", { name: ui["library.search"] })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: ui["onboarding.goals.focus.bein"], exact: true })).toBeVisible();
    await expect(addIn(page, "Utfall med manualer")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
    await expect(addButton(page)).toBeFocused();
  });

  test("filters live by text and Chips, announces the count once, and shows the no-results line", async ({ page }) => {
    await page.goto("/plan");
    await addButton(page).click();
    const s = sheet(page);
    await s.getByRole("searchbox", { name: ui["library.search"] }).fill("kabel");
    await expect(page.getByRole("status")).toHaveText(/øvelser?$/);
    await expect(addIn(page, "Kabelcrunch")).toBeVisible();
    await expect(addIn(page, "Utfall med manualer")).toHaveCount(0);
    await s.getByRole("button", { name: ui["onboarding.goals.focus.mage"], exact: true }).click();
    await expect(addIn(page, "Kabelcrunch")).toBeVisible();
    await expect(addIn(page, "Hoftespark i kabel")).toHaveCount(0);
    await s.getByRole("searchbox", { name: ui["library.search"] }).fill("zzz");
    await expect(s.getByText(ui["library.none"])).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("0 øvelser");
  });

  test("adds a single-variant Exercise with 3 sets, keeps the sheet open, restores focus on Lukk and announces", async ({ page }) => {
    await page.goto("/plan");
    await addButton(page).click();
    await addIn(page, "Utfall med manualer").click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page).getByRole("heading", { name: fmt("library.title", { workout: "Helkropp A" }) })).toBeFocused();
    await sheet(page).getByRole("button", { name: ui["library.close"], exact: true }).click();
    await expect(sheet(page)).toBeHidden();
    const a = workoutCard(page, "Helkropp A");
    await expect(rowsOf(a).last()).toContainText("Utfall med manualer");
    await expect(rowsOf(a).last()).toContainText("3 sett");
    await expect(addButton(page)).toBeFocused();
    await expect(page.getByRole("status")).toHaveText(
      fmt("library.added", { exercise: "Utfall med manualer", workout: "Helkropp A" }),
    );
    await page.reload();
    await expect(rowsOf(workoutCard(page, "Helkropp A")).last()).toContainText("Utfall med manualer");
    // Already in the Workout: "Er i økten", no Legg til.
    await addButton(page).click();
    await expect(addIn(page, "Utfall med manualer")).toHaveCount(0);
    await expect(sheet(page).getByText(ui["library.in-workout"]).first()).toBeVisible();
  });

  test("a family asks 'Velg variant' in place: no pick answers inline, a pick adds that variant", async ({ page }) => {
    await page.goto("/plan");
    await addButton(page).click();
    await addIn(page, "Roing").click();
    const s = sheet(page);
    await expect(s.getByRole("radiogroup", { name: ui["library.variant"] })).toBeVisible();
    await expect(s.getByRole("radio", { checked: true })).toHaveCount(0);
    await s.getByRole("button", { name: ui["library.add"], exact: true }).click();
    await expect(s.getByText(ui["library.variant.error"])).toBeVisible();
    await s.getByRole("radio", { name: "Kabel" }).click();
    await s.getByRole("button", { name: ui["library.add"], exact: true }).click();
    await expect(s.getByRole("radiogroup", { name: ui["library.variant"] })).toHaveCount(0);
    await expect(rowsOf(workoutCard(page, "Helkropp A")).last()).toContainText("Sittende kabelroing");
  });

  test("works with the keyboard only", async ({ page }) => {
    await page.goto("/plan");
    await addButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.type("utfall");
    await expect(addIn(page, "Utfall med manualer")).toBeVisible();
    await addIn(page, "Utfall med manualer").focus();
    await page.keyboard.press("Enter");
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
    await expect(addButton(page)).toBeFocused();
  });

  test("an open Session keeps its snapshot while an Exercise is added", async ({ page }) => {
    await page.goto("/");
    await startSession(page);
    await page.goto("/plan");
    await addButton(page).click();
    await addIn(page, "Utfall med manualer").click();
    await expect(sheet(page).getByText(ui["library.in-workout"]).first()).toBeVisible();
    await page.goto("/");
    await startButton(page).click();
    await expect(page.getByText(ui["rom.progress"].replace("{n}", "1").replace("{total}", "6"))).toBeVisible();
  });

  test("fits 320 px with the sheet open, no small controls, no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/plan");
    await addButton(page).click();
    await expect(sheet(page)).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
    await addIn(page, "Roing").click();
    expect(await axeViolations(page)).toEqual([]);
  });
});

// Story 3.4: Build my own Workout.
const createButton = (page: Page) => page.getByRole("button", { name: ui["plan.own.create"], exact: true });
const draft = (page: Page) => page.getByRole("region", { name: ui["plan.own.draft.legend"], exact: true });
const draftAdd = (page: Page) => draft(page).getByRole("button", { name: ui["plan.add"], exact: true });
const ownSheet = (page: Page, workout = ui["plan.own.draft.legend"]) =>
  page.getByRole("dialog", { name: fmt("library.title", { workout }) });
const saveButton = (page: Page) => draft(page).getByRole("button", { name: ui["plan.own.save"], exact: true });

test.describe("Build my own Workout", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("names it, adds Exercises, saves, lists it outside the rotation and survives reload", async ({ page }) => {
    await page.goto("/plan");
    await createButton(page).click();
    await expect(draft(page).getByRole("textbox", { name: ui["plan.own.name"] })).toBeFocused();
    await draft(page).getByRole("textbox", { name: ui["plan.own.name"] }).fill("Mine armer");
    await draftAdd(page).click();
    await ownSheet(page, "Mine armer").getByRole("button", { name: fmt("library.add.item", { exercise: "Utfall med manualer" }), exact: true }).click();
    await ownSheet(page, "Mine armer").getByRole("button", { name: fmt("library.add.item", { exercise: "Hammercurl" }), exact: true }).click();
    await ownSheet(page, "Mine armer").getByRole("button", { name: ui["library.close"], exact: true }).click();
    await expect(draftAdd(page)).toBeFocused();
    await expect(draft(page)).toContainText("Hammercurl");
    await expect(draft(page)).toContainText("3 sett");
    await saveButton(page).click();
    await expect(draft(page)).toHaveCount(0);
    const own = workoutCard(page, "Mine armer");
    await expect(own).toContainText("Utfall med manualer");
    await expect(own.getByText(ui["plan.next.sr"])).toHaveCount(0);
    await expect(page.getByText(ui["plan.own.empty"])).toHaveCount(0);
    await expect(workoutCard(page, "Helkropp A").getByText(ui["plan.next.sr"])).toHaveCount(1);
    await page.reload();
    await expect(workoutCard(page, "Mine armer")).toContainText("Utfall med manualer");
    // Edit with the same controls as a Split Workout.
    await workoutCard(page, "Mine armer").getByRole("button", { name: fmt("plan.add.label", { workout: "Mine armer" }), exact: true }).click();
    await page.getByRole("dialog", { name: fmt("library.title", { workout: "Mine armer" }) }).getByRole("button", { name: fmt("library.add.item", { exercise: "Sideløft" }), exact: true }).click();
    await expect(workoutCard(page, "Mine armer")).toContainText("Sideløft");
  });

  test("saving with no Exercise or no name writes nothing and moves focus", async ({ page }) => {
    await page.goto("/plan");
    await createButton(page).click();
    await saveButton(page).click();
    await expect(draft(page).getByText(ui["plan.own.name.error"])).toBeVisible();
    await expect(draft(page).getByRole("textbox", { name: ui["plan.own.name"] })).toBeFocused();
    await draft(page).getByRole("textbox", { name: ui["plan.own.name"] }).fill("Tom");
    await saveButton(page).click();
    await expect(draft(page).getByText(ui["plan.own.no-exercises"])).toBeVisible();
    await expect(draftAdd(page)).toBeFocused();
    await page.reload();
    await expect(page.getByText(ui["plan.own.empty"])).toBeVisible();
  });

  test("Avbryt discards the draft and returns focus to Lag egen økt", async ({ page }) => {
    await page.goto("/plan");
    await createButton(page).click();
    await draft(page).getByRole("textbox", { name: ui["plan.own.name"] }).fill("Bort");
    await draft(page).getByRole("button", { name: ui["plan.own.cancel"], exact: true }).click();
    await expect(draft(page)).toHaveCount(0);
    await expect(createButton(page)).toBeFocused();
    await expect(page.getByText(ui["plan.own.empty"])).toBeVisible();
  });

  test("fits 320 px with no small controls and no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/plan");
    await createButton(page).click();
    await draft(page).getByRole("textbox", { name: ui["plan.own.name"] }).fill("Smal");
    await draftAdd(page).click();
    await ownSheet(page, "Smal").getByRole("button", { name: fmt("library.add.item", { exercise: "Hammercurl" }), exact: true }).click();
    // Scroll the draft's top into view so the fixed tab bar does not cover the controls under test.
    await page.evaluate(() => document.querySelectorAll("*").forEach((el) => (el.scrollTop = 0)));
    await page.getByRole("heading", { level: 1 }).scrollIntoViewIfNeeded();
    expect(await smallControls(page)).toEqual([]);
    await draft(page).getByRole("textbox", { name: ui["plan.own.name"] }).scrollIntoViewIfNeeded();
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("Endre mål (Story 3.6) on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  const open = async (page: Page) => {
    await page.goto("/plan");
    await page.getByRole("button", { name: ui["plan.change-goals"], exact: true }).click();
    await expect(page).toHaveURL(/\/endre-mal$/);
  };
  const stepHeading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
  const next = (page: Page) => page.getByRole("button", { name: ui["onboarding.next"], exact: true });
  const weeklyValue = (page: Page) => page.getByRole("spinbutton", { name: ui["onboarding.goals.weekly.label"] });
  const goalsChanges = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const get = open.result.transaction("events").objectStore("events").getAll();
            get.onsuccess = () => {
              open.result.close();
              resolve(get.result.filter((e: { type: string }) => e.type === "GoalChange").length);
            };
          };
        }),
    );

  test("opens prefilled as 'Steg 1 av 4' and Back returns to Plan with nothing written", async ({ page }) => {
    await page.goto("/plan");
    const before = await goalsChanges(page);
    await open(page);
    await expect(stepHeading(page, ui["onboarding.step.3"])).toBeVisible();
    await expect(page.getByText("Endre mål · Steg 1 av 4", { exact: true })).toBeVisible();
    await expect(page.getByRole("radio", { name: ui["onboarding.goals.experience.helt-ny"], exact: true })).toBeChecked();
    await expect(page.getByRole("button", { name: ui["onboarding.goals.focus.bein"], exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: ui["a11y.back"], exact: true }).click();
    await expect(page).toHaveURL(/\/plan$/);
    expect(await goalsChanges(page)).toBe(before);
  });

  test("changing the Weekly Goal and picking a new Split makes it active, history stays", async ({ page }) => {
    await page.goto("/plan");
    const before = await goalsChanges(page);
    await open(page);
    await page.getByRole("button", { name: ui["onboarding.goals.weekly.increase"], exact: true }).click();
    await next(page).click();
    await expect(stepHeading(page, ui["onboarding.step.4"])).toBeFocused();
    await expect(page.getByText("Endre mål · Steg 2 av 4", { exact: true })).toBeVisible();
    await next(page).click();
    await expect(stepHeading(page, ui["onboarding.step.5"])).toBeVisible();
    await answerReality(page);
    await next(page).click();
    await next(page).click();
    await expect(page.getByText("Endre mål · Steg 4 av 4", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^Velg Push\/Pull\/Bein$|^Velg Overkropp\/Underkropp$/ }).first().click();
    await expect(page).toHaveURL(/\/plan$/);
    await expect(page.getByText("Helkropp A/B", { exact: true })).toHaveCount(0);
    expect(await goalsChanges(page)).toBe(before + 1);
    await page.reload();
    await expect(page.getByText("Helkropp A/B", { exact: true })).toHaveCount(0);
  });

  test("unchanged answers write no GoalChange, and 'Behold nåværende plan' keeps the Split", async ({ page }) => {
    await page.goto("/plan");
    const before = await goalsChanges(page);
    await open(page);
    await next(page).click();
    await next(page).click();
    await answerReality(page);
    await next(page).click();
    await next(page).click();
    await page.getByRole("button", { name: ui["endre.keep-plan"], exact: true }).click();
    await expect(page).toHaveURL(/\/plan$/);
    await expect(page.getByText("Helkropp A/B", { exact: true })).toBeVisible();
    expect(await goalsChanges(page)).toBe(before);
  });

  test("leaving after step 1 keeps the new goal and the current Split", async ({ page }) => {
    await page.goto("/plan");
    const before = await goalsChanges(page);
    await open(page);
    await page.getByRole("button", { name: ui["onboarding.goals.weekly.decrease"], exact: true }).click();
    await next(page).click();
    await expect(stepHeading(page, ui["onboarding.step.4"])).toBeVisible();
    await page.goto("/plan");
    await expect(page.getByText("Helkropp A/B", { exact: true })).toBeVisible();
    expect(await goalsChanges(page)).toBe(before + 1);
    await open(page);
    await expect(weeklyValue(page)).toHaveValue(/2/);
  });

  test("fits 320 px with no small controls and no axe violations on every step", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    for (const name of [ui["onboarding.step.3"], ui["onboarding.step.4"], ui["onboarding.step.5"]]) {
      await expect(stepHeading(page, name)).toBeVisible();
      expect(await smallControls(page)).toEqual([]);
      expect(await axeViolations(page)).toEqual([]);
      if (name === ui["onboarding.step.5"]) await answerReality(page);
      await next(page).click();
      if (name === ui["onboarding.step.5"]) await next(page).click();
    }
    await expect(page.getByRole("button", { name: ui["endre.keep-plan"], exact: true })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });
});
