import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import { NEXT_A } from "./room";
import { monday, seed, seedSessionSets, sessionId } from "./seed";
import { axeViolations, smallControls, ui } from "./views";
import { addDays } from "../src/rules/streak";

const DAY = addDays(monday(1), 0);
const BENCH = "exercise.bench-press-barbell";
const SQUAT = "exercise.squat-barbell";

/** One finished Session with three Sets, opened from its history row. */
async function openDetail(page: Page) {
  await page.goto("/");
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await seed(page, 3, [DAY]);
  await seedSessionSets(page, 0, [
    { exerciseId: BENCH, kg: 60, reps: 8, effort: { scale: "rpe", value: 8.5 } },
    { exerciseId: BENCH, kg: 62.5, reps: 6, effort: { scale: "light-medium-heavy", value: "medium" } },
    { exerciseId: SQUAT, kg: 80, reps: 5 },
  ]);
  await page.goto("/fremgang");
  await page.getByRole("link", { name: /Helkropp A/ }).click();
  await expect(page).toHaveURL(/\/fremgang\/okt\?id=/);
  await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeFocused();
}

const setButton = (page: Page, n: number, kg: string) => page.getByRole("button", { name: new RegExp(`^Sett ${n}\\s+${kg} kg`) });
const dialog = (page: Page) => page.getByRole("dialog");
const option = (page: Page, label: string) => dialog(page).getByRole("button", { name: label, exact: true });

test.describe("Økt-detalj", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a history row opens the Session: h1 focused, Sets by Exercise, Fremgang tab active", async ({ page }) => {
    await openDetail(page);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Benkpress", "Knebøy"]);
    await expect(page.locator("main li").filter({ hasText: "Sett 1" }).first()).toContainText("60 kg · 8 reps");
    await expect(page.locator("main li").filter({ hasText: "Sett 2" }).first()).toContainText("62,5 kg · 6 reps");
    await expect(page.getByRole("navigation", { name: ui["tab.nav.label"] }).getByRole("link", { name: ui["tab.fremgang"] })).toHaveAttribute("aria-current", "page");
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
  });

  test("each Set row shows its effort in the scale it was logged with; an unrated Set shows none", async ({ page }) => {
    await openDetail(page);
    await expect(page.locator("main li").filter({ hasText: "Sett 1" }).first()).toContainText("Innsats: RPE 8,5");
    await expect(page.locator("main li").filter({ hasText: "Sett 2" }).first()).toContainText("Innsats: Middels");
    await expect(page.locator("main li").filter({ hasText: "80 kg" })).not.toContainText("Innsats");
    // Endre sett changes kg and reps only: the rating stays.
    await setButton(page, 1, "60").click();
    await option(page, ui["logging.set.edit"]).click();
    await dialog(page).getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true }).fill("65");
    await option(page, ui["logging.set.save"]).click();
    await expect(page.locator("main li").filter({ hasText: "65 kg · 8 reps" })).toContainText("Innsats: RPE 8,5");
  });

  test("Endre sett saves, shows endret, and the charts follow; XP and Level stay", async ({ page }) => {
    await openDetail(page);
    await setButton(page, 1, "80").click();
    await option(page, ui["logging.set.edit"]).click();
    await dialog(page).getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true }).fill("85");
    await option(page, ui["logging.set.save"]).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(setButton(page, 1, "85")).toBeFocused();
    await expect(page.locator("main li").filter({ hasText: "85 kg · 5 reps" })).toContainText(ui["okt.set-edited"]);
    await page.getByRole("main").getByRole("link", { name: ui["okt.back"] }).click();
    await expect(page.getByRole("region", { name: ui["fremgang.frame.weight"] })).toContainText("85 kg");
    await expect(page.getByText("1 økter fullført")).toBeVisible();
    await expect(page.getByText("+95 XP")).toBeVisible();
  });

  test("Slett sett asks first; Behold changes nothing; Slett removes the row, renumbers and keeps XP", async ({ page }) => {
    await openDetail(page);
    await setButton(page, 1, "60").click();
    await option(page, ui["logging.set.delete"]).click();
    await expect(dialog(page)).toHaveAccessibleName(ui["logging.set.delete-question"]);
    await option(page, ui["logging.set.keep"]).click();
    await expect(setButton(page, 1, "60")).toBeVisible();
    await setButton(page, 1, "60").click();
    await option(page, ui["logging.set.delete"]).click();
    await option(page, ui["logging.set.delete-confirm"]).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(setButton(page, 1, "62,5")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.getByRole("main").getByRole("link", { name: ui["okt.back"] }).click();
    await expect(page.getByText("+95 XP")).toBeVisible();
    await expect(page.getByText("1 økter fullført")).toBeVisible();
  });

  test("reload keeps the same Økt-detalj", async ({ page }) => {
    await openDetail(page);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
    await expect(setButton(page, 1, "60")).toBeVisible();
  });

  test("a zero-Set Session lists no Set rows", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await seed(page, 3, [DAY], 0);
    await page.goto("/fremgang");
    await page.getByRole("link", { name: /Helkropp A/ }).click();
    await expect(page.getByText(ui["okt.no-sets"])).toBeVisible();
    await expect(page.locator("main li")).toHaveCount(0);
  });

  test("an unknown id says Fant ikke økta, with the way back", async ({ page }) => {
    await page.goto(`/fremgang/okt?id=${sessionId(99)}`);
    await expect(page.getByRole("heading", { level: 1, name: ui["okt.not-found"] })).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: ui["okt.back"] }).click();
    await expect(page).toHaveURL(/\/fremgang$/);
  });

  test("fits 320 px without sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openDetail(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(await smallControls(page)).toEqual([]);
  });
});
