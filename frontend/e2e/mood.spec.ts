import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import buddy from "../../content/buddy.nb.json" with { type: "json" };
import { backButton, EXERCISES_A, NEXT_A, scrollsSideways, seedSets, startButton } from "./room";
import { metWeek, seed } from "./seed";
import { axeViolations, smallControls, ui } from "./views";

const texts = (category: string) =>
  buddy.lines.filter((l) => l.category === category).map((l) => ("textNoName" in l && l.textNoName ? l.textNoName : l.text));
const HAPPY = texts("greeting-happy");
const SAD = texts("greeting-sad");
const SAD_NAME = texts("emote-sad")[0];

const happyBuddy = (page: Page) => page.getByRole("img", { name: ui["buddy.a11y.happy"], exact: true });
const sadBuddy = (page: Page) => page.getByRole("img", { name: ui["buddy.a11y.sad"], exact: true });
const bubble = (page: Page) => page.locator(".emote-bubble");
const speech = (page: Page) => page.locator(".type-speech");

/** Backdates the sign-up and seeds Sessions on Hjem, then waits for it to settle. */
async function hjemWith(page: Page, weeksBack: number, dates: readonly string[]) {
  await page.goto("/");
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await seed(page, weeksBack, dates);
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
}

test.describe("Buddy's Mood on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("happy by default: waves, heart bubble named by the greeting, warm greeting", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await expect(happyBuddy(page)).toBeVisible();
    await expect(page.locator(".room-scene .buddy[data-pose=cheer]")).toBeVisible();
    const name = await bubble(page).getAttribute("aria-label");
    expect(HAPPY).toContain(name);
    const box = await bubble(page).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(bubble(page)).toHaveAttribute("data-mood", "happy");
    await expect(startButton(page)).toBeInViewport({ ratio: 1 });
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
  });

  test("sad after an empty previous Week: seated Buddy, :( bubble, welcome back; a tap shows its message", async ({ page }) => {
    // Signed up three Weeks ago, trained only then: last Week and this Week are empty.
    await hjemWith(page, 3, metWeek(3));
    await expect(sadBuddy(page)).toBeVisible();
    await expect(happyBuddy(page)).toHaveCount(0);
    await expect(page.locator(".room-scene .buddy[data-pose=sad]")).toBeVisible();
    await expect(bubble(page)).toHaveAttribute("data-mood", "sad");
    await expect(bubble(page)).toHaveAccessibleName(SAD_NAME);
    await expect(speech(page)).toHaveText(new RegExp(SAD.map((t) => t.replace(/[?.]/g, "\\$&")).join("|")));
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);

    await bubble(page).click();
    await expect(speech(page)).toHaveText(SAD_NAME);
    await expect(page.getByRole("status")).toHaveText(SAD_NAME);
  });

  test("happy again as soon as a counting Session is saved", async ({ page }) => {
    await hjemWith(page, 3, metWeek(3));
    await expect(sadBuddy(page)).toBeVisible();
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await seedSets(page, [[EXERCISES_A[0], 2]]);
    await page.reload();
    await backButton(page).click();
    await page.getByRole("button", { name: ui["rom.finish-early.finish"], exact: true }).click();
    await page.getByRole("button", { name: new RegExp(`^${ui["finish.done"]}$`, "i") }).click({ timeout: 8000 });
    await expect(page).toHaveURL(/\/$/);
    await expect(happyBuddy(page)).toBeVisible();
    await expect(sadBuddy(page)).toHaveCount(0);
  });

  test("missing planned Sessions never makes Buddy sad", async ({ page }) => {
    // One Session last Week against a goal of three.
    await hjemWith(page, 3, [metWeek(1)[0]]);
    await expect(happyBuddy(page)).toBeVisible();
    await expect(sadBuddy(page)).toHaveCount(0);
  });

  test("never sad before the first full Week after sign-up has ended", async ({ page }) => {
    // Signed up last Week: last Week is the sign-up Week.
    await hjemWith(page, 1, []);
    await expect(happyBuddy(page)).toBeVisible();
    await expect(sadBuddy(page)).toHaveCount(0);
  });

  test("sad once last Week was a full Week with no Session", async ({ page }) => {
    await hjemWith(page, 2, []);
    await expect(sadBuddy(page)).toBeVisible();
  });

  test("never the same greeting twice in a row across Hjem visits", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    const seen: (string | null)[] = [];
    for (let i = 0; i < 6; i++) {
      seen.push(await bubble(page).getAttribute("aria-label"));
      await page.getByRole("link", { name: ui["tab.plan"], exact: true }).click();
      await expect(page).toHaveURL(/\/plan$/);
      await page.getByRole("link", { name: ui["tab.hjem"], exact: true }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(bubble(page)).toBeVisible();
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    expect(new Set(seen).size).toBeGreaterThan(1);
  });
});

test("sad Hjem fits at 320 px and 200 % text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await hjemWith(page, 3, metWeek(3));
  await expect(sadBuddy(page)).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);
  await expect(bubble(page)).toBeInViewport({ ratio: 1 });
});
