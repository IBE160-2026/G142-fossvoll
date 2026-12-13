import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import exercises from "../../content/exercises.nb.json" with { type: "json" };
import { NEXT_A } from "./room";
import { metWeek, monday, seed, seedWeights } from "./seed";
import { axeViolations, smallControls, ui } from "./views";
import { addDays } from "../src/rules/streak";

const BENCH = "exercise.bench-press-barbell";
const BENCH_NAME = (() => {
  const e = exercises.exercises.find((x) => x.id === BENCH)!;
  return e.variant ? `${e.name} (${e.variant})` : e.name;
})();
const OTHER = exercises.exercises.find((x) => x.id !== BENCH)!;
const OTHER_NAME = OTHER.variant ? `${OTHER.name} (${OTHER.variant})` : OTHER.name;

/** Seeds Sessions in the last two Weeks and a climbing bench press, then opens Fremgang. */
async function withHistory(page: Page) {
  await page.goto("/");
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await seed(page, 4, [...metWeek(2), ...metWeek(1)]);
  await seedWeights(page, [
    { date: addDays(monday(4), 1), exerciseId: BENCH, kg: 60 },
    { date: addDays(monday(2), 1), exerciseId: BENCH, kg: 62.5 },
    { date: addDays(monday(1), 1), exerciseId: BENCH, kg: 70 },
  ]);
  await page.goto("/fremgang");
  await expect(page.getByText(/\+10 kg på 5 uker/)).toBeVisible();
}

const weightCard = (page: Page) => page.getByRole("region", { name: ui["fremgang.frame.weight"] });
const sessionsCard = (page: Page) => page.getByRole("region", { name: ui["fremgang.frame.sessions"] });

test.describe("Progress charts", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("both charts show with their text summaries", async ({ page }) => {
    await withHistory(page);
    await expect(weightCard(page)).toContainText(BENCH_NAME);
    await expect(weightCard(page)).toContainText("+10 kg på 5 uker");
    await expect(sessionsCard(page)).toContainText("6 økter på 5 uker.");
    await expect(sessionsCard(page)).toContainText("Ukemålet nådd 2 uker på rad.");
    expect(await axeViolations(page)).toEqual([]);
  });

  test("the tooltip opens on focus, stays, moves with focus and closes on Esc", async ({ page }) => {
    await withHistory(page);
    const cols = weightCard(page).locator(".chart-col");
    await cols.first().focus();
    await expect(page.getByRole("tooltip")).toContainText("Uke");
    await page.waitForTimeout(1500);
    await expect(page.getByRole("tooltip")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("tooltip")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await cols.nth(1).click();
    await expect(page.getByRole("tooltip")).toBeVisible();
    await page.getByRole("heading", { level: 1 }).click();
    await expect(page.getByRole("tooltip")).toHaveCount(0);
  });

  test("Vis som tabell swaps the chart for a table and back", async ({ page }) => {
    await withHistory(page);
    await weightCard(page).getByRole("button", { name: ui["chart.show-table"] }).click();
    const table = weightCard(page).getByRole("table");
    await expect(table.getByRole("columnheader")).toHaveText([ui["chart.table.week"], ui["chart.table.heaviest"], ui["chart.table.change"]]);
    await expect(table).toContainText("70 kg");
    await expect(table).toContainText("+7,5 kg");
    await weightCard(page).getByRole("button", { name: ui["chart.show-chart"] }).click();
    await expect(weightCard(page).getByRole("table")).toHaveCount(0);
    await sessionsCard(page).getByRole("button", { name: ui["chart.show-table"] }).click();
    const sessions = sessionsCard(page).getByRole("table");
    await expect(sessions.getByRole("columnheader")).toHaveText([ui["chart.table.week"], ui["chart.table.sessions"], ui["chart.table.goal-met"]]);
    await expect(sessions).toContainText("★ ja");
  });

  test("Bytt øvelse picks another Exercise; one never logged shows the empty frame", async ({ page }) => {
    await withHistory(page);
    await weightCard(page).getByRole("button", { name: ui["chart.switch-exercise"] }).click();
    const dialog = page.getByRole("dialog", { name: ui["chart.exercise.title"] });
    await expect(dialog.getByRole("button", { name: BENCH_NAME, exact: true })).toBeFocused();
    await dialog.getByRole("button", { name: OTHER_NAME, exact: true }).click();
    await expect(weightCard(page)).toContainText(`Ingen sett for ${OTHER_NAME} ennå. Etter første sett tegner jeg streken.`);
    await expect(weightCard(page).getByRole("button", { name: ui["chart.switch-exercise"] })).toBeFocused();
  });

  test("one data point is a single square marker with no line", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await seed(page, 2, metWeek(1));
    await seedWeights(page, [{ date: addDays(monday(0), 0), exerciseId: BENCH, kg: 60 }]);
    await page.goto("/fremgang");
    await expect(weightCard(page)).toContainText("Benkpress (Stang): 60 kg");
    await expect(weightCard(page).locator(".chart-marker")).toHaveCount(1);
    await expect(weightCard(page).locator(".chart-step, .chart-rise")).toHaveCount(0);
  });

  test("Esc in the picker changes nothing", async ({ page }) => {
    await withHistory(page);
    await weightCard(page).getByRole("button", { name: ui["chart.switch-exercise"] }).click();
    await page.keyboard.press("Escape");
    await expect(weightCard(page)).toContainText("+10 kg på 5 uker");
  });

  test("fits 320 px without sideways page scroll and every control is 44 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await withHistory(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(await smallControls(page)).toEqual([]);
  });
});
