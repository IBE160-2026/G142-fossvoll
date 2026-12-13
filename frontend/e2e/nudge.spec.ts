import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import buddy from "../../content/buddy.nb.json" with { type: "json" };
import { NEXT_A, openExercise, scrollsSideways, startSession, tag, TAGS_A, waitForArrival } from "./room";
import { monday, seedWeights } from "./seed";
import { axeViolations, smallControls, ui } from "./views";

const SQUAT = "exercise.squat-barbell";
const MESSAGE = buddy.lines.find((l) => l.category === "nudge")!.text.replace("{kg}", "60").replace("{next}", "62,5");
const SQUAT_TAG = TAGS_A[1];

const emote = (page: Page) => page.getByRole("button", { name: ui["nudge.emote"], exact: true });
const kg = (page: Page) => page.getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true });
const logButton = (page: Page) => page.getByRole("button", { name: ui["logging.log"], exact: true });
const step = (page: Page) => page.getByRole("radio", { name: "62,5 kg · ny!", exact: true });
const keep = (page: Page) => page.getByRole("radio", { name: "Behold 60 kg", exact: true });
const message = (page: Page) => page.locator(".logging-sheet").getByText(MESSAGE, { exact: true });

/** Knebøy at 60 kg in each of the two Weeks before this one. */
async function seedStall(page: Page) {
  await page.goto("/");
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await seedWeights(page, [
    { date: monday(2), exerciseId: SQUAT, kg: 60 },
    { date: monday(1), exerciseId: SQUAT, kg: 60 },
  ]);
}

/** Walks Buddy to the Knebøy station (without opening the sheet). */
async function arriveAtSquat(page: Page) {
  await tag(page, SQUAT_TAG).focus();
  await page.keyboard.press("Enter");
  await waitForArrival(page);
}

/** Records every message the status region announces. */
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

const nudgeAnswers = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const request = idb.transaction("events", "readonly").objectStore("events").getAll();
          request.onsuccess = () => {
            idb.close();
            resolve(request.result.filter((e) => e.type === "NudgeAnswer").map((e) => e.data));
          };
          request.onerror = () => reject(request.error);
        };
      }),
  );

test.describe("progression nudge (Story 5.5) on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a stall: \"!\" on arrival; the sheet has the message, 62,5 ny! and the choice; accepting logs step", async ({ page }) => {
    await seedStall(page);
    await startSession(page);
    await recordStatus(page);
    await arriveAtSquat(page);
    await expect(emote(page)).toBeVisible();
    await emote(page).click();

    await expect(page.getByRole("heading", { level: 2, name: "Knebøy", exact: true })).toBeFocused();
    await expect(message(page)).toBeVisible();
    await expect(kg(page)).toHaveValue("62,5");
    await expect(kg(page)).toHaveAttribute("aria-valuetext", "62,5 kilo, ny");
    await expect(page.locator(".stepper-tag")).toHaveText(ui["stepper.new-tag"]);
    await expect(step(page)).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText(ui["nudge.caption"], { exact: true })).toBeVisible();
    // On a phone the open sheet carries the message: the "!" goes away.
    await expect(emote(page)).toHaveCount(0);

    await logButton(page).click();
    await expect(page.locator(".toast", { hasText: "Sett 1 logget · 62,5 kg × 8" })).toBeVisible();
    await expect.poll(() => nudgeAnswers(page)).toEqual([
      expect.objectContaining({ exerciseId: SQUAT, previousKg: 60, suggestedKg: 62.5, choice: "step" }),
    ]);
    // Set 2: no nudge, no tag, no "!".
    await expect(message(page)).toHaveCount(0);
    await expect(page.locator(".stepper-tag")).toHaveCount(0);
    await expect(emote(page)).toHaveCount(0);
    // The message was announced once; the "!" never on its own.
    await expect.poll(async () => (await statusLog(page)).some((m) => m.includes("Pluss 15 XP"))).toBe(true);
    const log = await statusLog(page);
    expect(log.filter((m) => m === MESSAGE)).toHaveLength(1);
    expect(log).not.toContain(ui["nudge.emote"]);
  });

  test("Behold 60 kg: kg 60 without the tag, logs keep with the same XP", async ({ page }) => {
    await seedStall(page);
    await startSession(page);
    await recordStatus(page);
    await arriveAtSquat(page);
    await openExercise(page, "Knebøy");
    await keep(page).click();
    await expect(kg(page)).toHaveValue("60");
    await expect(kg(page)).toHaveAttribute("aria-valuetext", "60 kilo");
    await expect(page.locator(".stepper-tag")).toHaveCount(0);
    await logButton(page).click();
    await expect.poll(() => nudgeAnswers(page)).toEqual([expect.objectContaining({ choice: "keep" })]);
    await expect.poll(async () => (await statusLog(page)).some((m) => m.includes("60 kilo") && m.includes("Pluss 15 XP"))).toBe(true);
    await expect(message(page)).toHaveCount(0);
  });

  test("another weight clears the tag and the choice; walking away keeps the nudge for the return", async ({ page }) => {
    await seedStall(page);
    await startSession(page);
    await arriveAtSquat(page);
    await openExercise(page, "Knebøy");
    await kg(page).fill("65");
    await expect(page.locator(".stepper-tag")).toHaveCount(0);
    await expect(step(page)).toHaveAttribute("aria-checked", "false");
    await expect(keep(page)).toHaveAttribute("aria-checked", "false");

    await tag(page, TAGS_A[0]).focus();
    await page.keyboard.press("Enter");
    await waitForArrival(page);
    await expect(emote(page)).toHaveCount(0);
    await arriveAtSquat(page);
    await expect(emote(page)).toBeVisible();
    expect(await nudgeAnswers(page)).toEqual([]);
  });

  test("no stall, no nudge", async ({ page }) => {
    await startSession(page);
    await arriveAtSquat(page);
    await expect(emote(page)).toHaveCount(0);
    await openExercise(page, "Knebøy");
    await expect(page.getByRole("radiogroup", { name: ui["nudge.choice.label"] })).toHaveCount(0);
  });

  test("fits 320 px: LOGG SETT visible, no small controls, no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await seedStall(page);
    await startSession(page);
    await arriveAtSquat(page);
    await expect(emote(page)).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    await openExercise(page, "Knebøy");
    await expect(message(page)).toBeVisible();
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  });
});

test("docked on a 1280 × 800 desktop: the sheet opens on arrival with the message, and the \"!\" stays over Buddy", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await seedStall(page);
  await startSession(page);
  await arriveAtSquat(page);
  await expect(emote(page)).toBeVisible();
  await expect(message(page)).toBeVisible();
  await expect(kg(page)).toHaveValue("62,5");
  await expect(logButton(page)).toBeInViewport({ ratio: 1 });
  expect(await axeViolations(page)).toEqual([]);
});
