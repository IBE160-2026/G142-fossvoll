// Story 1.8b: fix a Set. A done pip opens its Set's Choice dialog: Endre sett · Slett sett.
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import content from "../../content/buddy.nb.json" with { type: "json" };
import {
  EXERCISES_A,
  openExercise,
  PROGRESS_1,
  scrollsSideways,
  seedSets,
  startSession,
  tag,
  tagExercise,
  TAGS_A,
  waitForArrival,
} from "./room";
import { axeViolations, smallControls, ui } from "./views";

const SAVE_FAILED = content.lines.find((l) => l.category === "save-failed")!.text;
const [BENCH] = EXERCISES_A;

const sheet = (page: Page, exercise: string) => page.getByRole("region", { name: exercise, exact: true });
const title = (page: Page, exercise: string) => page.getByRole("heading", { level: 2, name: exercise, exact: true });
const logButton = (page: Page) => page.getByRole("button", { name: ui["logging.log"], exact: true });
const toast = (page: Page) => page.locator(".toast", { hasText: /^Sett \d+ logget/ });
const pips = (page: Page) =>
  page.getByRole("list", { name: ui["logging.pips.label"], exact: true }).getByRole("listitem");
const pipButton = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page, question: string) => page.getByRole("dialog", { name: question, exact: true });
const menu = (page: Page) => dialog(page, ui["logging.set.question"]);
const option = (page: Page, label: string) => page.getByRole("dialog").getByRole("button", { name: label, exact: true });
const marker = (page: Page) => page.locator(".next-marker");

/** Walks Buddy to a station by its tag (focused first, so the camera shows it) and waits for him. */
async function walkTo(page: Page, tagName: string) {
  await tag(page, tagName).focus();
  await tag(page, tagName).click();
  await waitForArrival(page);
  // On a phone, the arrival's box opens the sheet.
  await openExercise(page, tagExercise(tagName));
}

/** Types a Set's values in the sheet and taps LOGG SETT; waits for its Toast and status message. */
async function logValues(page: Page, n: number, weight: string, count: string) {
  const form = sheet(page, "Benkpress");
  await form.getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true }).fill(weight);
  await form.getByRole("spinbutton", { name: ui["stepper.reps.label"], exact: true }).fill(count);
  await logButton(page).click();
  await expect(toast(page)).toHaveText(`Sett ${n} logget · ${weight} kg × ${count}`);
  // Its status message has been announced (so a recording started next does not catch it).
  await expect(page.locator('[role="status"]')).toHaveText(new RegExp(`^Sett ${n} logget`));
}

/** Records, in the page, every message the status region announces. */
async function recordStatus(page: Page) {
  await page.evaluate(() => {
    const region = document.querySelector('[role="status"]')!;
    const log: string[] = [];
    (window as unknown as { statusLog: string[] }).statusLog = log;
    new MutationObserver(() => {
      const text = region.textContent?.trim();
      if (text) log.push(text);
    }).observe(region, { childList: true, characterData: true, subtree: true });
  });
}
const statusLog = (page: Page) => page.evaluate(() => (window as unknown as { statusLog: string[] }).statusLog);

/** Every row of an IndexedDB store. */
const readStore = (page: Page, store: string) =>
  page.evaluate(
    (name) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const request = idb.transaction(name, "readonly").objectStore(name).getAll();
          request.onsuccess = () => {
            idb.close();
            resolve(request.result);
          };
          request.onerror = () => reject(request.error);
        };
      }),
    store,
  );
const storedSets = async (page: Page) =>
  (await readStore(page, "sets")).sort((a, b) => ((a.id as string) < (b.id as string) ? -1 : 1));
const setOutbox = async (page: Page) => (await readStore(page, "outbox")).filter((e) => e.type === "Set");

const logged = (n: number, kg: string, reps: number) => `Sett ${n}, ${kg} kilo, ${reps} reps, logget`;

test.describe("fixing a Set on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("pips name their Set; Esc on the dialog writes nothing and returns focus to the pip", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");
    await expect(pips(page)).toHaveText([logged(1, "60", 8), "Sett 2, nå", "Sett 3"]);
    // Only the done pip is a button.
    await expect(sheet(page, "Benkpress").locator(".set-pip-button")).toHaveCount(1);
    const before = { sets: await storedSets(page), outbox: await setOutbox(page) };

    await pipButton(page, logged(1, "60", 8)).click();
    await expect(menu(page)).toBeVisible();
    await expect(option(page, ui["logging.set.cancel"])).toBeFocused();
    await expect(page.getByRole("dialog").getByRole("button")).toHaveText([
      ui["logging.set.cancel"],
      ui["logging.set.edit"],
      ui["logging.set.delete"],
    ]);
    expect(await axeViolations(page)).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(pipButton(page, logged(1, "60", 8))).toBeFocused();
    expect(await storedSets(page)).toEqual(before.sets);
    expect(await setOutbox(page)).toEqual(before.outbox);
  });

  test("Endre sett: 62,5 × 8 is saved in the same Set; the pip names it; one status message", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");
    const [original] = await storedSets(page);
    await recordStatus(page);

    await pipButton(page, logged(1, "60", 8)).click();
    await option(page, ui["logging.set.edit"]).click();
    const edit = dialog(page, "Endre sett 1");
    await expect(edit).toBeVisible();
    await expect(option(page, ui["logging.set.cancel"])).toBeFocused();
    const kg = edit.getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true });
    const reps = edit.getByRole("spinbutton", { name: ui["stepper.reps.label"], exact: true });
    await expect(kg).toHaveValue("60");
    await expect(reps).toHaveValue("8");
    // The barbell's step.
    await edit.getByRole("button", { name: ui["stepper.kg.increase"], exact: true }).click();
    await expect(kg).toHaveValue("62,5");
    expect(await axeViolations(page)).toEqual([]);
    await option(page, ui["logging.set.save"]).click();

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(pipButton(page, logged(1, "62,5", 8))).toBeFocused();
    await expect(pips(page)).toHaveText([logged(1, "62,5", 8), "Sett 2, nå", "Sett 3"]);
    // The sheet's own fields are untouched.
    await expect(sheet(page, "Benkpress").getByRole("spinbutton", { name: ui["stepper.kg.label"] })).toHaveValue(
      "60",
    );

    const sets = await storedSets(page);
    expect(sets).toHaveLength(1);
    expect(sets[0]).toEqual({ ...original, weightKg: 62.5, updatedAt: expect.any(String) });
    expect(Date.parse(sets[0].updatedAt as string)).toBeGreaterThan(Date.parse(original.updatedAt as string));
    const outbox = await setOutbox(page);
    expect(outbox).toHaveLength(2);
    expect(outbox[1]).toEqual(
      expect.objectContaining({ id: original.id, updatedAt: sets[0].updatedAt, deletedAt: null }),
    );
    expect((outbox[1].data as { weightKg: number }).weightKg).toBe(62.5);

    await page.waitForTimeout(400);
    expect(await statusLog(page)).toEqual(["Sett 1 endret, 62,5 kilo, 8 reps."]);
  });

  test("Endre sett with 0 reps says Sjekk tallet, focuses it and writes nothing", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");
    const before = await storedSets(page);

    await pipButton(page, logged(1, "60", 8)).click();
    await option(page, ui["logging.set.edit"]).click();
    const edit = dialog(page, "Endre sett 1");
    const reps = edit.getByRole("spinbutton", { name: ui["stepper.reps.label"], exact: true });
    await reps.fill("0");
    await option(page, ui["logging.set.save"]).click();
    await expect(reps).toBeFocused();
    await expect(reps).toHaveAttribute("aria-invalid", "true");
    await expect(edit.getByText(ui["stepper.invalid"], { exact: true })).toBeVisible();
    await expect(edit).toBeVisible();
    await page.waitForTimeout(200);
    expect(await storedSets(page)).toEqual(before);
    expect(await setOutbox(page)).toHaveLength(1);

    // Avbryt closes it, still writing nothing.
    await option(page, ui["logging.set.cancel"]).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await storedSets(page)).toEqual(before);
  });

  test("keyboard only: Slett sett on Set 2 of 3 tombstones it; focus on the title; logget, logget, nå", async ({
    page,
  }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");
    await logValues(page, 2, "62,5", "8");
    await logValues(page, 3, "65", "6");
    const [a, b, c] = await storedSets(page);
    await recordStatus(page);

    await title(page, "Benkpress").focus();
    // Title, the How-To "?", then the pips.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(pipButton(page, logged(2, "62,5", 8))).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(option(page, ui["logging.set.cancel"])).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(option(page, ui["logging.set.delete"])).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog(page, ui["logging.set.delete-question"])).toBeVisible();
    await expect(option(page, ui["logging.set.keep"])).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(option(page, ui["logging.set.delete-confirm"])).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(title(page, "Benkpress")).toBeFocused();
    await expect(pips(page)).toHaveText([logged(1, "60", 8), logged(2, "65", 6), "Sett 3, nå"]);
    await expect(sheet(page, "Benkpress").getByText("Sett 3 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();

    const sets = await storedSets(page);
    expect(sets).toHaveLength(3);
    expect(sets[0]).toEqual(a);
    expect(sets[2]).toEqual(c);
    expect(sets[1]).toEqual({ ...b, updatedAt: expect.any(String), deletedAt: sets[1].updatedAt });
    expect(Date.parse(sets[1].updatedAt as string)).toBeGreaterThan(Date.parse(b.updatedAt as string));
    const outbox = await setOutbox(page);
    expect(outbox).toHaveLength(4);
    expect(outbox[3]).toEqual(expect.objectContaining({ id: b.id, deletedAt: sets[1].deletedAt }));

    await page.waitForTimeout(400);
    expect(await statusLog(page)).toEqual(["Sett 2 slettet."]);
  });

  test("keyboard only: Endre sett with the arrow keys; focus returns to the pip", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");

    await title(page, "Benkpress").focus();
    // Title, the How-To "?", then the pip.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(pipButton(page, logged(1, "60", 8))).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(option(page, ui["logging.set.edit"])).toBeFocused();
    await page.keyboard.press("Enter");
    const edit = dialog(page, "Endre sett 1");
    await expect(option(page, ui["logging.set.cancel"])).toBeFocused();
    const kg = edit.getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true });
    const reps = edit.getByRole("spinbutton", { name: ui["stepper.reps.label"], exact: true });
    // Back through reps +, reps, reps −, kg +, to kg.
    for (let i = 0; i < 5; i++) await page.keyboard.press("Shift+Tab");
    await expect(kg).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(kg).toHaveValue("62,5");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(reps).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(reps).toHaveValue("7");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(option(page, ui["logging.set.save"])).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(pipButton(page, logged(1, "62,5", 7))).toBeFocused();
    expect(await storedSets(page)).toEqual([expect.objectContaining({ weightKg: 62.5, reps: 7, deletedAt: null })]);
  });

  test("Lagre with unchanged values writes nothing and announces nothing; focus returns to the pip", async ({
    page,
  }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");
    await recordStatus(page);

    await pipButton(page, logged(1, "60", 8)).click();
    await option(page, ui["logging.set.edit"]).click();
    await expect(dialog(page, "Endre sett 1")).toBeVisible();
    await option(page, ui["logging.set.save"]).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(pipButton(page, logged(1, "60", 8))).toBeFocused();
    await page.waitForTimeout(400);
    expect(await statusLog(page)).toEqual([]);
    expect(await setOutbox(page)).toHaveLength(1);
  });

  test("a double tap on Slett deletes once: one status message, one outbox entry, focus on the title", async ({
    page,
  }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");
    await logValues(page, 2, "62,5", "8");
    await recordStatus(page);

    await pipButton(page, logged(2, "62,5", 8)).click();
    await option(page, ui["logging.set.delete"]).click();
    await option(page, ui["logging.set.delete-confirm"]).dblclick();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(title(page, "Benkpress")).toBeFocused();
    await page.waitForTimeout(400);
    expect(await statusLog(page)).toEqual(["Sett 2 slettet."]);
    expect(await setOutbox(page)).toHaveLength(3);
  });

  test("Slett sett, then Behold: nothing is written", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, 1, "60", "8");
    const before = await storedSets(page);

    await pipButton(page, logged(1, "60", 8)).click();
    await option(page, ui["logging.set.delete"]).click();
    await expect(dialog(page, ui["logging.set.delete-question"])).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await option(page, ui["logging.set.keep"]).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(pipButton(page, logged(1, "60", 8))).toBeFocused();
    expect(await storedSets(page)).toEqual(before);
    expect(await setOutbox(page)).toHaveLength(1);
  });

  test("deleting a Set of a done Exercise makes it not done again; NESTE goes back to the bench", async ({
    page,
  }) => {
    await startSession(page);
    await seedSets(page, [[BENCH, 3]]);
    await page.reload();
    await expect(sheet(page, "Benkpress").getByText("Sett 4 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    await expect(tag(page, "Benkpress, øvelse 1 av 6, ferdig")).toHaveAttribute("data-state", "done");
    await expect(marker(page)).toHaveAttribute("data-at", "station-1");

    await pipButton(page, logged(3, "20", 10)).click();
    await option(page, ui["logging.set.delete"]).click();
    await option(page, ui["logging.set.delete-confirm"]).click();

    await expect(title(page, "Benkpress")).toBeFocused();
    await expect(pips(page)).toHaveText([logged(1, "20", 10), logged(2, "20", 10), "Sett 3, nå"]);
    await expect(tag(page, "Benkpress, øvelse 1 av 6, neste")).toHaveAttribute("data-state", "next");
    await expect(marker(page)).toHaveAttribute("data-at", "station-0");
    await expect(page.getByText(PROGRESS_1, { exact: true })).toBeVisible();
  });

  test.describe("when a write fails", () => {
    // Every rewrite of a Set (edit or tombstone: a put) throws.
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
          if (this.name === "sets") throw new DOMException("sets put failed (e2e)", "UnknownError");
          return put.call(this, value, key);
        };
      });
    });

    test("a failed delete closes the dialog, Buddy's save-failed line is announced, nothing changes", async ({
      page,
    }) => {
      await startSession(page);
      await walkTo(page, TAGS_A[0]);
      await logValues(page, 1, "60", "8");
      const before = { sets: await storedSets(page), outbox: await setOutbox(page) };
      await recordStatus(page);

      await pipButton(page, logged(1, "60", 8)).click();
      await option(page, ui["logging.set.delete"]).click();
      await option(page, ui["logging.set.delete-confirm"]).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(pipButton(page, logged(1, "60", 8))).toBeFocused();
      await page.waitForTimeout(400);
      expect(await statusLog(page)).toEqual([SAVE_FAILED]);
      expect(await storedSets(page)).toEqual(before.sets);
      expect(await setOutbox(page)).toEqual(before.outbox);
      await expect(pips(page)).toHaveText([logged(1, "60", 8), "Sett 2, nå", "Sett 3"]);
    });

    test("a failed edit closes the dialog, Buddy's save-failed line is announced, nothing changes", async ({
      page,
    }) => {
      await startSession(page);
      await walkTo(page, TAGS_A[0]);
      await logValues(page, 1, "60", "8");
      const before = { sets: await storedSets(page), outbox: await setOutbox(page) };
      await recordStatus(page);

      await pipButton(page, logged(1, "60", 8)).click();
      await option(page, ui["logging.set.edit"]).click();
      const edit = dialog(page, "Endre sett 1");
      await edit.getByRole("button", { name: ui["stepper.kg.increase"], exact: true }).click();
      await option(page, ui["logging.set.save"]).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(pipButton(page, logged(1, "60", 8))).toBeFocused();
      await page.waitForTimeout(400);
      expect(await statusLog(page)).toEqual([SAVE_FAILED]);
      expect(await storedSets(page)).toEqual(before.sets);
      expect(await setOutbox(page)).toEqual(before.outbox);
    });
  });
});

test("320 × 640 with 5 Sets: 5 done pips, no now pip, no small controls, no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await startSession(page);
  await seedSets(page, [[BENCH, 5]]);
  await page.reload();
  await expect(sheet(page, "Benkpress").getByText("Sett 6 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
  await expect(pips(page)).toHaveText([1, 2, 3, 4, 5].map((n) => logged(n, "20", 10)));
  await expect(page.locator('.set-pip[data-state="now"]')).toHaveCount(0);
  expect(await smallControls(page)).toEqual([]);
  expect(await scrollsSideways(page)).toBe(false);
  expect(await axeViolations(page)).toEqual([]);

  // The dialog's edit step fits too.
  await pipButton(page, logged(5, "20", 10)).click();
  await option(page, ui["logging.set.edit"]).click();
  await expect(dialog(page, "Endre sett 5")).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);
  expect(await axeViolations(page)).toEqual([]);
});
