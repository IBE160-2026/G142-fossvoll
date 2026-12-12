// Story 1.9: the Session XP bar, the "+15 XP" pop and the Mini-map.
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import {
  appendSnapshotExercises,
  buddySlot,
  choiceBox,
  EXERCISES_A,
  floorPoint,
  joystick,
  miniMapSquare,
  room,
  scrollsSideways,
  seedSets,
  startSession,
  tag,
  TAGS_A,
  waitForArrival,
  xpBar,
  xpPops,
  xpText,
} from "./room";
import { axeViolations, smallControls, ui } from "./views";

const [BENCH, SQUAT, SHOULDER, CURL, LAT, TRICEPS] = EXERCISES_A;

const sheet = (page: Page, exercise: string) => page.getByRole("region", { name: exercise, exact: true });
const title = (page: Page, exercise: string) => page.getByRole("heading", { level: 2, name: exercise, exact: true });
const logButton = (page: Page) => page.getByRole("button", { name: ui["logging.log"], exact: true });
const pips = (page: Page) =>
  page.getByRole("list", { name: ui["logging.pips.label"], exact: true }).getByRole("listitem");
const option = (page: Page, label: string) => page.getByRole("dialog").getByRole("button", { name: label, exact: true });
const stationTag = (page: Page, index: number) => page.locator(`[data-spot="station-${index}"]`);
const miniMap = (page: Page) => page.locator(".mini-map");
const status = (page: Page) => page.locator('[role="status"]');

/** Waits for the pops still showing to go away (they last 1.2 s). */
const noPops = (page: Page) => expect(xpPops(page)).toHaveCount(0, { timeout: 3000 });

/** Each Mini-map square's state, in Workout order. */
const squareStates = (page: Page) =>
  page.locator(".mini-map-cell").evaluateAll((cells) => cells.map((c) => c.getAttribute("data-state")));

test.describe("XP bar and Mini-map on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("start: an empty bar of 320, square 1 next and the rest later; the Mini-map is hidden from AT and Tab", async ({
    page,
  }) => {
    await startSession(page);
    const bar = xpBar(page);
    await expect(bar).toHaveAttribute("aria-valuetext", xpText(0));
    await expect(bar).toHaveAttribute("aria-valuenow", "0");
    await expect(bar).toHaveAttribute("aria-valuemax", "320");
    expect(await squareStates(page)).toEqual(["next", "later", "later", "later", "later", "later"]);
    // Each square carries its Workout number, the one on its station's tag.
    await expect(page.locator(".mini-map-number")).toHaveText(["1", "2", "3", "4", "5", "6"]);
    // ▼ on the next square, nothing on the later ones.
    await expect(miniMapSquare(page, 1).locator("svg")).toHaveCount(1);
    await expect(miniMapSquare(page, 2).locator("svg")).toHaveCount(0);
    // 18 px squares in 44 × 44 targets.
    const cell = (await miniMapSquare(page, 1).boundingBox())!;
    expect([Math.round(cell.width), Math.round(cell.height)]).toEqual([44, 44]);
    const square = (await miniMapSquare(page, 1).locator(".mini-map-square").boundingBox())!;
    expect([Math.round(square.width), Math.round(square.height)]).toEqual([18, 18]);
    // From the door at 375 px: the bench and the rack are in view (Exercises 1–3).
    await expect(page.locator(".mini-map-cell[data-in-view]")).toHaveCount(3);
    await expect(miniMapSquare(page, 1)).toHaveAttribute("data-run-start", "true");
    await expect(miniMapSquare(page, 3)).toHaveAttribute("data-run-end", "true");

    await expect(miniMap(page)).toHaveAttribute("aria-hidden", "true");
    expect(
      await miniMap(page).evaluate(
        (el) => el.querySelectorAll("a, button, input, select, textarea, [tabindex]").length,
      ),
    ).toBe(0);
    // Tab from Back goes straight to the first station tag.
    await page.getByRole("button", { name: ui["a11y.back"], exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(tag(page, TAGS_A[0])).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
  });

  test("the 8th Set: the bar steps to 120 and one pop shows; a delete keeps 120 with no pop", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [
      [BENCH, 3],
      [SQUAT, 3],
      [SHOULDER, 1],
    ]);
    await page.reload();
    await expect(sheet(page, "Skulderpress")).toBeVisible();
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(105));
    await expect(xpPops(page)).toHaveCount(0);

    await logButton(page).click();
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(120));
    await expect(xpPops(page)).toHaveCount(1);
    await expect(xpPops(page)).toHaveText("+15XP");
    await expect(xpPops(page)).toHaveAttribute("aria-hidden", "true");
    expect(await xpPops(page).evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    // The status message is the one from Story 1.7.
    await expect(status(page)).toHaveText("Sett 2 logget, 20 kilo, 10 reps. Pluss 15 XP.");
    await noPops(page);

    // Delete Skulderpress Set 1: XP is never taken away.
    await page.getByRole("button", { name: "Sett 1, 20 kilo, 10 reps, logget", exact: true }).click();
    await option(page, ui["logging.set.delete"]).click();
    await option(page, ui["logging.set.delete-confirm"]).click();
    await expect(status(page)).toHaveText(ui["logging.set.status-deleted"].replace("{n}", "1"));
    await expect(pips(page)).toHaveText([/logget$/, "Sett 2, nå", "Sett 3"]);
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(120));
    await expect(xpPops(page)).toHaveCount(0);

    // And after a reload too.
    await page.reload();
    await expect(sheet(page, "Skulderpress")).toBeVisible();
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(120));
  });

  test("resume with 5 Sets: the bar reads 75 at once, with no pop", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [
      [BENCH, 3],
      [SQUAT, 2],
    ]);
    await page.reload();
    await expect(sheet(page, "Knebøy")).toBeVisible();
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(75));
    await expect(xpBar(page)).toHaveAttribute("aria-valuenow", "75");
    await expect(xpPops(page)).toHaveCount(0);
    expect(await squareStates(page)).toEqual(["done", "next", "later", "later", "later", "later"]);
  });

  test("cap: 18 of 18 Sets fill 270; extra Sets keep 270 and still pop", async ({ page }) => {
    await startSession(page);
    await seedSets(
      page,
      EXERCISES_A.map((id) => [id, 3] as const),
    );
    await page.reload();
    await expect(sheet(page, "Triceps pushdown")).toBeVisible();
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(270));
    expect(await squareStates(page)).toEqual(["done", "done", "done", "done", "done", "done"]);
    // The fill stops short of the finish bonus's last segment.
    const [track, fill] = [
      (await xpBar(page).boundingBox())!,
      (await xpBar(page).locator(".xp-bar-fill").boundingBox())!,
    ];
    expect(fill.width / track.width).toBeCloseTo(270 / 320, 1);

    for (const n of [4, 5]) {
      await noPops(page);
      await logButton(page).click();
      await expect(status(page)).toHaveText(new RegExp(`^Sett ${n} logget`));
      await expect(xpPops(page)).toHaveCount(1);
      await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(270));
    }
  });

  test("3 Sets logged: the Triceps pushdown square walks Buddy to the cable station with its sheet open", async ({
    page,
  }) => {
    await startSession(page);
    await seedSets(page, [[BENCH, 3]]);
    await page.reload();
    await expect(sheet(page, "Benkpress")).toBeVisible();
    await miniMapSquare(page, 6).click();
    await expect(room(page)).toHaveAttribute("data-walk-target", "station-4");
    await waitForArrival(page);
    await expect(title(page, "Triceps pushdown")).toBeFocused();
    await expect(page.locator(".station-choice")).toHaveCount(0);
    expect(await buddySlot(page)).toBeCloseTo(5.5);
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(45));
    await expect(stationTag(page, 4)).toHaveText("Triceps pushdown");
    // The camera follows him: the bracket now holds the cable station's square.
    await expect(miniMapSquare(page, 6)).toHaveAttribute("data-in-view", "true");
    await expect(miniMapSquare(page, 1)).not.toHaveAttribute("data-in-view", "true");
  });

  test("a done Exercise on a shared station: square 2 opens Knebøy with its done pips", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [
      [SQUAT, 3],
      [BENCH, 1],
    ]);
    await page.reload();
    await expect(sheet(page, "Benkpress")).toBeVisible();
    await expect(miniMapSquare(page, 2)).toHaveAttribute("data-state", "done");
    await expect(miniMapSquare(page, 2).locator("svg")).toHaveCount(1);
    await miniMapSquare(page, 2).click();
    await waitForArrival(page);
    await expect(title(page, "Knebøy")).toBeFocused();
    await expect(pips(page)).toHaveText([/^Sett 1, .*logget$/, /^Sett 2, .*logget$/, /^Sett 3, .*logget$/]);
    await expect(stationTag(page, 1)).toHaveText("Knebøy");
    await expect(page.locator(".station-choice")).toHaveCount(0);
  });

  test("Buddy already at the station: the square switches the sheet to its Exercise", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [[SQUAT, 1]]);
    await page.reload();
    await expect(sheet(page, "Knebøy")).toBeVisible();
    const section = await page.locator(".logging-sheet").elementHandle();
    await miniMapSquare(page, 3).click();
    await expect(title(page, "Skulderpress")).toBeFocused();
    await expect(stationTag(page, 1)).toHaveText("Skulderpress");
    // The same sheet: no slide-up again.
    expect(await section!.evaluate((el) => el.isConnected)).toBe(true);
    // And back to Knebøy, though it is not offered by Bytt til's list order.
    await miniMapSquare(page, 2).click();
    await expect(title(page, "Knebøy")).toBeFocused();
  });

  test("from the door, a square at a station with nothing open: no boxes, straight to the sheet", async ({ page }) => {
    await startSession(page);
    await miniMapSquare(page, 3).click();
    await waitForArrival(page);
    await expect(title(page, "Skulderpress")).toBeFocused();
    await expect(page.locator(".station-choice")).toHaveCount(0);
  });

  test("walking elsewhere before arrival cancels the square's request", async ({ page }) => {
    await startSession(page);
    await miniMapSquare(page, 6).click();
    await expect(room(page)).toHaveAttribute("data-walk-target", "station-4");
    await stationTag(page, 0).click();
    await waitForArrival(page);
    // A normal arrival at the bench: its box, no sheet.
    await expect(choiceBox(page, "Benkpress")).toBeFocused();
    await expect(page.locator(".logging-sheet")).toHaveCount(0);
    // A later walk to the cable station by its tag is a normal arrival too.
    await stationTag(page, 4).focus();
    await stationTag(page, 4).click();
    await waitForArrival(page);
    await expect(choiceBox(page, "Triceps pushdown")).toBeFocused();
  });

  test("the room keeps its 180 px minimum with the sheet open", async ({ page }) => {
    await startSession(page);
    await miniMapSquare(page, 1).click();
    await waitForArrival(page);
    await expect(title(page, "Benkpress")).toBeFocused();
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    const box = (await room(page).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(180);
    expect(await scrollsSideways(page)).toBe(false);
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a logged Set: the pop shows without rising and the bar steps up", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    await miniMapSquare(page, 1).click();
    await expect(title(page, "Benkpress")).toBeFocused();
    await logButton(page).click();
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(15));
    await expect(xpPops(page)).toHaveCount(1);
    expect(await xpPops(page).evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    const first = (await xpPops(page).boundingBox())!;
    await page.waitForTimeout(500);
    const later = (await xpPops(page).boundingBox())!;
    expect(later.y).toBe(first.y);
    expect(await xpPops(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    // The fill has no width transition: a hard step.
    expect(await xpBar(page).locator(".xp-bar-fill").evaluate((el) => getComputedStyle(el).transitionDuration)).toBe(
      "0s",
    );
  });
});

test.describe("the Joystick on a 375 × 812 touch screen", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("a square tapped while a finger holds the Joystick does nothing", async ({ page }) => {
    await startSession(page);
    const finger = await floorPoint(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await expect(joystick(page)).toBeVisible();
    await miniMapSquare(page, 6).dispatchEvent("click");
    await page.waitForTimeout(300);
    await expect(room(page)).not.toHaveAttribute("data-walk-target");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    await expect(joystick(page)).toHaveCount(0);
    expect(await buddySlot(page)).toBeCloseTo(0.5);
    await expect(page.locator(".logging-sheet")).toHaveCount(0);
    // A later walk to the cable station by its tag is a normal arrival (the request is gone).
    await stationTag(page, 4).focus();
    await stationTag(page, 4).click();
    await waitForArrival(page);
    await expect(choiceBox(page, "Triceps pushdown")).toBeFocused();
  });
});

test.describe("a Joystick press during a square's walk", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("cancels the walk and its request: a later tag walk there shows the boxes", async ({ page }) => {
    await startSession(page);
    const finger = await floorPoint(page);
    await miniMapSquare(page, 6).click();
    await expect(room(page)).toHaveAttribute("data-walk-target", "station-4");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await expect(joystick(page)).toBeVisible();
    await expect(room(page)).not.toHaveAttribute("data-walk-target");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    await expect(joystick(page)).toHaveCount(0);
    expect(await buddySlot(page)).toBeLessThan(5);
    await expect(page.locator(".logging-sheet")).toHaveCount(0);
    // The request is gone: walking there by its tag is a normal arrival with its box.
    await stationTag(page, 4).focus();
    await page.keyboard.press("Enter");
    await waitForArrival(page);
    await expect(choiceBox(page, "Triceps pushdown")).toBeFocused();
    await expect(page.locator(".logging-sheet")).toHaveCount(0);
  });
});

test.describe("docked at 1280 × 800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("a square opens the docked sheet for that exact Exercise, done or not", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [
      [CURL, 3],
      [LAT, 1],
    ]);
    await page.reload();
    await expect(sheet(page, "Nedtrekk")).toBeVisible();
    // The whole room is in view: every square in the bracket.
    await expect(page.locator(".mini-map-cell[data-in-view]")).toHaveCount(6);
    await miniMapSquare(page, 4).click();
    await waitForArrival(page);
    await expect(title(page, "Bicepscurl")).toBeFocused();
    await expect(pips(page)).toHaveText([/logget$/, /logget$/, /logget$/]);
    await miniMapSquare(page, 3).click();
    await waitForArrival(page);
    await expect(title(page, "Skulderpress")).toBeFocused();
    await expect(stationTag(page, 1)).toHaveText("Skulderpress");
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(60));
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("reflow", () => {
  test("320 px with 8 Exercises: the squares wrap to 2 rows, no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await startSession(page);
    await appendSnapshotExercises(page, [
      { exerciseId: BENCH, plannedSets: 3, equipmentId: "equipment.barbell-bench" },
      { exerciseId: TRICEPS, plannedSets: 2, equipmentId: "equipment.cable-machine" },
    ]);
    await page.reload();
    await expect(miniMapSquare(page, 8)).toBeVisible();
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", xpText(0, 23 * 15 + 50));
    const rows = new Set(
      await page.locator(".mini-map-cell").evaluateAll((cells) => cells.map((c) => c.getBoundingClientRect().top)),
    );
    expect(rows.size).toBe(2);
    expect(await scrollsSideways(page)).toBe(false);
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("200 % text: the header and Mini-map fit, no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 1280 });
    await startSession(page);
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await expect(xpBar(page)).toBeVisible();
    await expect(miniMapSquare(page, 6)).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("812 × 375: no sideways scroll, a square still opens the docked sheet", async ({ page }) => {
    await page.setViewportSize({ width: 812, height: 375 });
    await startSession(page);
    expect(await scrollsSideways(page)).toBe(false);
    await miniMapSquare(page, 2).click();
    await waitForArrival(page);
    await expect(title(page, "Knebøy")).toBeFocused();
    expect(await scrollsSideways(page)).toBe(false);
  });
});
