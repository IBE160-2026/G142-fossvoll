import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import { backButton, EXERCISES_A, NEXT_A, scrollsSideways, seedSets, startButton } from "./room";
import { axeViolations, smallControls, ui } from "./views";
import { isoWeek } from "../src/rules/iso-week";
import { addDays, mondayOf } from "../src/rules/streak";

const pad = (n: number) => String(n).padStart(2, "0");
const now = new Date();
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
/** The Monday `weeksAgo` Weeks before this Week's. */
const monday = (weeksAgo: number) => addDays(mondayOf(TODAY), -7 * weeksAgo);
const weekNo = (weeksAgo: number) => Number(isoWeek(monday(weeksAgo)).slice(6));
const card = (page: Page) => page.getByRole("region", { name: ui["ukemal.title"] });
const table = (page: Page) => card(page).getByRole("table");

/**
 * Backdates the sign-up (the first GoalChange) to `weeksBack` Weeks ago and writes one
 * finished Session per date (loggedSetCount 3), straight into IndexedDB; then reloads.
 */
async function seed(page: Page, weeksBack: number, dates: readonly string[]) {
  const signUpWeek = isoWeek(monday(weeksBack));
  await page.evaluate(
    ({ signUpWeek, dates }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("events", "readwrite");
          const store = tx.objectStore("events");
          const all = store.getAll();
          all.onsuccess = () => {
            for (const e of all.result.filter((x: { type: string }) => x.type === "GoalChange")) {
              store.put({ ...e, data: { ...e.data, effectiveFromWeek: signUpWeek } });
            }
            dates.forEach((date, i) => {
              const id = `0190${String(i).padStart(4, "0")}-0000-7000-8000-${String(i).padStart(12, "0")}`;
              const at = `${date}T10:00:00.000Z`;
              const base = { id, deviceId: "e2e", schemaVersion: 1 };
              store.add({
                ...base,
                type: "SessionStarted",
                occurredAt: at,
                data: { workoutId: "w", templateId: "workout.full-body-a", source: "rotation", localStartDate: date, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, exercises: [] },
              });
              store.add({ ...base, type: "SessionFinished", occurredAt: at, data: { loggedSetCount: 3, finishedAt: at } });
            });
          };
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { signUpWeek, dates },
  );
  await page.reload();
}

/** Three Sessions on three days of a past Week: its goal (3) is met. */
const metWeek = (weeksAgo: number) => [0, 1, 2].map((d) => addDays(monday(weeksAgo), d));

test.describe("Streak calendar on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("first Week: only this Week, Buddy's first-week line, no streak line", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await expect(page.getByText("Første uke! Vi tar det i ditt tempo.")).toBeVisible();
    await expect(table(page).getByRole("row")).toHaveCount(2); // header row + this Week
    await expect(card(page).getByText(/på rad/)).toHaveCount(0);
    await expect(card(page).getByRole("link", { name: ui["tab.fremgang"] })).toHaveAttribute("href", "/fremgang");
    await expect(startButton(page)).toBeInViewport({ ratio: 1 });
  });

  test("three met Weeks: the table, row headers, streak line and best streak", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await seed(page, 3, [...metWeek(3), ...metWeek(2), ...metWeek(1), TODAY]);
    await expect(page.getByText(ui["streak.line"].replace("{n}", "3"), { exact: true })).toBeVisible();
    await expect(page.getByText(ui["streak.best"].replace("{n}", "3"), { exact: true })).toBeVisible();
    await expect(page.getByText("Første uke! Vi tar det i ditt tempo.")).toHaveCount(0);
    await expect(table(page).getByRole("row")).toHaveCount(5);
    await expect(
      table(page).getByRole("rowheader", { name: ui["streak.week.met"].replace("{n}", String(weekNo(1))).replace("{count}", "3").replace("{goal}", "3") }),
    ).toBeVisible();
    await expect(table(page).getByRole("columnheader")).toHaveCount(7);
    await expect(table(page).locator("abbr[title='tirsdag']")).toHaveCount(1);
    // Today is trained: named "i dag, trent".
    await expect(table(page).getByRole("cell", { name: /i dag, trent$/ })).toHaveCount(1);
    await expect(table(page).getByRole("cell", { name: /, trent$/ }).first()).toBeAttached();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
    await expect(startButton(page)).toBeInViewport({ ratio: 1 });
  });

  test("a rest Week reads Hvile and ends the streak kindly", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await seed(page, 3, metWeek(3));
    await expect(card(page).getByText(ui["streak.rest"], { exact: true })).toHaveCount(2);
    await expect(table(page).getByRole("rowheader", { name: ui["streak.week.rest"].replace("{n}", String(weekNo(2))) })).toBeVisible();
    await expect(page.getByText(ui["streak.restart"], { exact: true })).toBeVisible();
    await expect(card(page).getByText(/på rad/)).toHaveCount(0);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("a finish that reaches four Weeks: Buddy cheers with hearts and the milestone line; a reload shows the normal Hjem", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    // Three met Weeks, plus two Sessions this Week (earlier days or today): the next finish meets Week four.
    const thisWeek = [addDays(TODAY, 0), addDays(TODAY, 0)];
    await seed(page, 3, [...metWeek(3), ...metWeek(2), ...metWeek(1), ...thisWeek]);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await seedSets(page, [[EXERCISES_A[0], 2]]);
    await page.reload();
    await backButton(page).click();
    await page.getByRole("button", { name: ui["rom.finish-early.finish"], exact: true }).click();
    await page.getByRole("button", { name: new RegExp(`^${ui["finish.done"]}$`, "i") }).click({ timeout: 8000 });
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(/Fire uker på rad/)).toBeVisible();
    await expect(page.getByTestId("milestone-hearts")).toBeVisible();
    await expect(page.locator(".room-scene .buddy[data-pose=cheer]")).toBeVisible();
    await expect(page.getByText(ui["streak.line"].replace("{n}", "4"), { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByText(ui["streak.line"].replace("{n}", "4"), { exact: true })).toBeVisible();
    await expect(page.getByText(/Fire uker på rad/)).toHaveCount(0);
    await expect(page.getByTestId("milestone-hearts")).toHaveCount(0);
    await expect(page.locator(".room-scene .buddy[data-pose=idle]")).toBeVisible();
  });
});

test("the calendar fits at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await seed(page, 3, [...metWeek(3), ...metWeek(2)]);
  await expect(table(page)).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);
  // The fixed Tab bar covers the lower card at 640 px; axe's target-size check needs it in view.
  await card(page).getByRole("link").evaluate((el) => el.scrollIntoView({ block: "center" }));
  expect(await axeViolations(page)).toEqual([]);
});
