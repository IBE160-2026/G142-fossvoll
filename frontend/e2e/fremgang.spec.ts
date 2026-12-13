import { expect } from "@playwright/test";
import { test } from "./fixtures";
import { NEXT_A } from "./room";
import { monday, seed } from "./seed";
import { axeViolations, smallControls, ui } from "./views";
import { addDays } from "../src/rules/streak";

const D1 = addDays(monday(1), 0);
const D2 = addDays(monday(1), 2);

test.describe("Fremgang", () => {
  test("no Sessions: empty frames, Buddy's line and START ØKT on the next Workout", async ({ page }) => {
    await page.goto("/fremgang");
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.fremgang.title"] })).toBeVisible();
    await expect(page.getByText("Etter første økt tegner jeg den første streken.")).toBeVisible();
    await expect(page.getByRole("region", { name: ui["fremgang.frame.weight"] })).toBeVisible();
    await expect(page.getByRole("region", { name: ui["fremgang.frame.sessions"] })).toBeVisible();
    await expect(page.getByText("0 økter fullført")).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole("button", { name: ui["hjem.start"] }).click();
    await expect(page).toHaveURL(/\/rom/);
  });

  test("history: Level, count and rows newest first with XP", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await seed(page, 3, [D1, D2]);
    await page.goto("/fremgang");
    await expect(page.getByText("2 økter fullført")).toBeVisible();
    const rows = page.locator("li").filter({ hasText: "XP" });
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("+95 XP");
    await expect(rows.first()).toContainText(/\d+\. \w+ · \d+ min · 0 øvelser/);
    const box = await rows.first().boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("a zero-Set Session says Ingen sett, with no XP and no Level gain", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await seed(page, 3, [D1], 0);
    await page.goto("/fremgang");
    await expect(page.getByText("0 økter fullført")).toBeVisible();
    const row = page.locator("li").filter({ hasText: ui["fremgang.no-sets"] });
    await expect(row).toHaveCount(1);
    await expect(row).not.toContainText("XP");
  });

  test("fits 320 px without scrolling sideways and has no small controls", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await seed(page, 3, [D1, D2]);
    await page.goto("/fremgang");
    await expect(page.getByText("2 økter fullført")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(await smallControls(page)).toEqual([]);
  });
});
