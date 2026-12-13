// Story 1.8: shared stations and room progress (tag states, NESTE, Bytt til, Edge chips).
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import {
  buddySlot,
  choiceBox,
  EXERCISES_A,
  garderobe,
  openExercise,
  PROGRESS_1,
  room,
  scrollsSideways,
  seedSets,
  slotFromPx,
  startSession,
  tag,
  TAGS_A,
  waitForArrival,
} from "./room";
import { axeViolations, smallControls, ui } from "./views";

const [BENCH, SQUAT, SHOULDER, CURL, LAT, TRICEPS] = EXERCISES_A;

const sheet = (page: Page, exercise: string) => page.getByRole("region", { name: exercise, exact: true });
const title = (page: Page, exercise: string) => page.getByRole("heading", { level: 2, name: exercise, exact: true });
const logButton = (page: Page) => page.getByRole("button", { name: ui["logging.log"], exact: true });
const switchButton = (page: Page, exercise: string) =>
  page.getByRole("button", { name: ui["logging.switch"].replace("{exercise}", exercise), exact: true });
const toast = (page: Page) => page.locator(".toast", { hasText: /^Sett \d+ logget/ });
const marker = (page: Page) => page.locator(".next-marker");
/** A station's tag button and its number badge, by 0-based station index. */
const stationTag = (page: Page, index: number) => page.locator(`[data-spot="station-${index}"]`);
const badge = (page: Page, index: number) => page.locator(".station-tag-slot").nth(index).locator(".station-tag-badge");
const progress = (n: number) => ui["rom.progress"].replace("{n}", String(n)).replace("{total}", "6");

/** The tags' accessible names with every Exercise of Helkropp A done (no sheet open). */
const TAGS_A_DONE = [
  "Benkpress, øvelse 1 av 6, ferdig",
  "Skulderpress, øvelse 3 av 6, ferdig. Knebøystativ, også Knebøy, ferdig",
  "Bicepscurl, øvelse 4 av 6, ferdig",
  "Nedtrekk, øvelse 5 av 6, ferdig",
  "Triceps pushdown, øvelse 6 av 6, ferdig",
];

/** Walks Buddy to a station by its tag (focused first, so the camera shows it) and waits for him. */
async function walkTo(page: Page, index: number) {
  // The Exercise the tag shows (its text, as written: CSS draws it in capitals).
  const exercise = (await stationTag(page, index).textContent())!.trim();
  await stationTag(page, index).focus();
  // Enter, not a tap: with the Mini-map row in the header, a front-row tag can sit under the
  // open sheet on a 375 × 812 phone.
  await page.keyboard.press("Enter");
  await waitForArrival(page);
  // On a phone, the arrival's box opens the sheet.
  await openExercise(page, exercise);
}

/** Taps LOGG SETT and waits until the sheet reads the next Set ("Sett n av 3"). */
async function logOne(page: Page, exercise: string, next: number) {
  await logButton(page).click();
  await expect(sheet(page, exercise).getByText(new RegExp(`^Sett ${next} av 3`))).toBeVisible();
}

/** Where the NESTE marker's centre is, as a fractional slot from the room's start (6.5 = the Garderobe). */
async function markerSlot(page: Page, scale = 3) {
  const [box, world] = await Promise.all([marker(page).boundingBox(), page.locator(".room-world").boundingBox()]);
  return slotFromPx(box!.x + box!.width / 2 - world!.x, scale);
}

/** Every stored Set, oldest first. */
const storedSets = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ id: string; exerciseId: string }[]>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const request = open.result.transaction("sets", "readonly").objectStore("sets").getAll();
          request.onsuccess = () => {
            open.result.close();
            resolve((request.result as { id: string; exerciseId: string }[]).sort((a, b) => (a.id < b.id ? -1 : 1)));
          };
          request.onerror = () => reject(request.error);
        };
      }),
  );

test.describe("room progress on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("NESTE stays on a partly done Exercise; a done station turns mint with ✓ and NESTE moves on", async ({
    page,
  }) => {
    await startSession(page);
    await expect(marker(page)).toHaveAttribute("data-at", "station-0");
    await walkTo(page, 0);
    await expect(title(page, "Benkpress")).toBeFocused();
    await logOne(page, "Benkpress", 2);
    await logOne(page, "Benkpress", 3);

    // Benkpress 2 of 3, Buddy at the rack: not done, NESTE stays on the bench.
    await walkTo(page, 1);
    await expect(title(page, "Knebøy")).toBeFocused();
    await expect(marker(page)).toHaveAttribute("data-at", "station-0");
    await expect(page.getByText(PROGRESS_1, { exact: true })).toBeVisible();
    await expect(tag(page, TAGS_A[0])).toHaveAttribute("data-state", "next");

    await walkTo(page, 0);
    await expect(title(page, "Benkpress")).toBeFocused();
    await logOne(page, "Benkpress", 4);
    // Done: mint tag, ✓ in place of the number, "…, ferdig"; NESTE moves to the rack.
    await expect(tag(page, "Benkpress, øvelse 1 av 6, ferdig")).toHaveAttribute("data-state", "done");
    await expect(badge(page, 0)).toHaveAttribute("data-state", "done");
    await expect(badge(page, 0)).toHaveText("");
    await expect(badge(page, 0).locator("svg")).toHaveCount(1);
    expect(await stationTag(page, 0).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(168, 220, 205)");
    await expect(marker(page)).toHaveAttribute("data-at", "station-1");
    await expect(page.getByText(progress(2), { exact: true })).toBeVisible();
    await expect(tag(page, "Knebøy, øvelse 2 av 6, neste. Knebøystativ, også Skulderpress")).toHaveAttribute(
      "data-state",
      "next",
    );
    await expect(badge(page, 1)).toHaveText("2");
    // The sheet never switches on its own, and the bench has no other Exercise to switch to.
    await expect(sheet(page, "Benkpress").getByText("Sett 4 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Bytt til/ })).toHaveCount(0);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("at the rack with Knebøy done, Bytt til Skulderpress logs a Skulderpress Set; the tag then reads 3 Skulderpress", async ({
    page,
  }) => {
    await startSession(page);
    await seedSets(page, [[SQUAT, 3]]);
    await page.reload();
    // Over plan: the sheet stays on Knebøy, and still offers Skulderpress.
    const squat = sheet(page, "Knebøy");
    await expect(squat.getByText("Sett 4 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    await expect(switchButton(page, "Skulderpress")).toBeVisible();
    await expect(stationTag(page, 1)).toHaveText("Knebøy");
    await expect(stationTag(page, 1)).toHaveAccessibleName("Knebøy, øvelse 2 av 6, ferdig. Knebøystativ, også Skulderpress");
    // The bench is still NESTE (Exercise 1 is not done).
    await expect(marker(page)).toHaveAttribute("data-at", "station-0");

    await switchButton(page, "Skulderpress").click();
    await expect(title(page, "Skulderpress")).toBeFocused();
    const shoulder = sheet(page, "Skulderpress");
    await expect(shoulder.getByText("Sett 1 av 3", { exact: true })).toBeVisible();
    await expect(page.getByRole("list", { name: ui["logging.pips.label"] }).getByRole("listitem")).toHaveText([
      "Sett 1, nå",
      "Sett 2",
      "Sett 3",
    ]);
    await expect(stationTag(page, 1)).toHaveText("Skulderpress");
    await expect(badge(page, 1)).toHaveText("3");
    // Knebøy is done, so it is not offered back.
    await expect(switchButton(page, "Knebøy")).toHaveCount(0);

    await logButton(page).click();
    await expect(toast(page)).toHaveText("Sett 1 logget · 0 kg × 10");
    await expect.poll(async () => (await storedSets(page)).at(-1)?.exerciseId).toBe(SHOULDER);
    expect(await storedSets(page)).toHaveLength(4);

    await walkTo(page, 0);
    await expect(title(page, "Benkpress")).toBeFocused();
    await expect(stationTag(page, 1)).toHaveText("Skulderpress");
    await expect(badge(page, 1)).toHaveText("3");
    await expect(stationTag(page, 1)).toHaveAccessibleName(
      "Skulderpress, øvelse 3 av 6. Knebøystativ, også Knebøy, ferdig",
    );
  });

  test("keyboard: Bytt til is next after the title and moves focus to the new title", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    await tag(page, TAGS_A[1]).focus();
    await page.keyboard.press("Enter");
    // The arrival's boxes: Knebøy first, focused.
    await expect(choiceBox(page, "Knebøy")).toBeFocused();
    await expect(choiceBox(page, "Skulderpress")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(title(page, "Knebøy")).toBeFocused();
    // The How-To "?" comes next to the title, then the pips (not done yet), then Bytt til.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: ui["logging.how-to.open"].replace("{exercise}", "Knebøy"), exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(switchButton(page, "Skulderpress")).toBeFocused();
    // ▶ as a text link, a 44 px target.
    const box = (await switchButton(page, "Skulderpress").boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    await expect(switchButton(page, "Skulderpress")).toHaveClass(/text-link/);
    // The same sheet: its form resets for Skulderpress, with no remount (no second slide-up).
    const section = await page.locator(".logging-sheet").elementHandle();
    await page.keyboard.press("Enter");
    await expect(title(page, "Skulderpress")).toBeFocused();
    await expect(switchButton(page, "Knebøy")).toBeVisible();
    expect(await section!.evaluate((el) => el.isConnected)).toBe(true);
    await expect(sheet(page, "Skulderpress")).toHaveCount(1);
    expect(await sheet(page, "Skulderpress").evaluate((el, old) => el === old, section)).toBe(true);
    // The tag shows the sheet's Exercise (the bench is still NESTE).
    await expect(stationTag(page, 1)).toHaveText("Skulderpress");
    await expect(stationTag(page, 1)).toHaveAccessibleName("Skulderpress, øvelse 3 av 6. Knebøystativ, også Knebøy");

    // Arriving at the rack again keeps the sheet on Skulderpress.
    await stationTag(page, 1).focus();
    await page.keyboard.press("Enter");
    await expect(title(page, "Skulderpress")).toBeFocused();
    await expect(stationTag(page, 1)).toHaveText("Skulderpress");
  });

  test("a shared tag names its other Exercise with its state: Skulderpress, neste", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [
      [BENCH, 3],
      [SQUAT, 3],
    ]);
    await page.reload();
    // Resumes on Knebøy (the newest Set); Skulderpress is NESTE at the same station.
    await expect(sheet(page, "Knebøy")).toBeVisible();
    await expect(stationTag(page, 1)).toHaveAccessibleName(
      "Knebøy, øvelse 2 av 6, ferdig. Knebøystativ, også Skulderpress, neste",
    );
    await expect(marker(page)).toHaveAttribute("data-at", "station-1");
  });

  test("resume: Buddy is back at the rack with the sheet on the newest Set's Exercise", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [
      [SQUAT, 1],
      [SHOULDER, 1],
    ]);
    await page.reload();
    await expect(sheet(page, "Skulderpress").getByText("Sett 2 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    expect(await buddySlot(page)).toBeCloseTo(2.5);
    await expect(stationTag(page, 1)).toHaveText("Skulderpress");
    await expect(switchButton(page, "Knebøy")).toBeVisible();
  });

  test("the Edge chip counts not-done Exercises and walks past done stations", async ({ page }) => {
    await startSession(page);
    // The dumbbell rack and lat station done; the newest Set at the cable station (the far end).
    await seedSets(page, [
      [CURL, 3],
      [LAT, 3],
      [TRICEPS, 1],
    ]);
    await page.reload();
    await expect(sheet(page, "Triceps pushdown")).toBeVisible();
    // Past the start: the bench (1) and the rack (2); the done stations count nothing.
    await expect(page.locator(".edge-chip-start")).toHaveText("3 til");
    await page.locator(".edge-chip-start").click();
    await expect(room(page)).toHaveAttribute("data-walk-target", "station-1");
    await waitForArrival(page);
    await expect(choiceBox(page, "Knebøy")).toBeFocused();
  });

  test("keyboard only: every Exercise logged to plan through the tags and Bytt til; every tag ferdig, NESTE over the Garderobe", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    const logThree = async (exercise: string) => {
      for (let n = 1; n <= 3; n++) {
        await logButton(page).focus();
        await page.keyboard.press("Enter");
        await expect(sheet(page, exercise).getByText(new RegExp(`^Sett ${n + 1} av 3`))).toBeVisible();
      }
    };
    const stationsInOrder: [number, string][] = [
      [0, "Benkpress"],
      [1, "Knebøy"],
      [2, "Bicepscurl"],
      [3, "Nedtrekk"],
      [4, "Triceps pushdown"],
    ];
    for (const [index, exercise] of stationsInOrder) {
      await stationTag(page, index).focus();
      await page.keyboard.press("Enter");
      await expect(choiceBox(page, exercise)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(title(page, exercise)).toBeFocused();
      await logThree(exercise);
      if (exercise === "Knebøy") {
        await switchButton(page, "Skulderpress").focus();
        await page.keyboard.press("Enter");
        await expect(title(page, "Skulderpress")).toBeFocused();
        await logThree("Skulderpress");
      }
    }
    await expect(page.getByText(ui["rom.progress.done"], { exact: true })).toBeVisible();
    await expect(marker(page)).toHaveAttribute("data-at", "garderobe");
    // Leave the cable station so no tag is held by an open sheet.
    await garderobe(page).focus();
    await page.keyboard.press("Enter");
    await waitForArrival(page);
    const tags = page.locator(".station-tag");
    for (const [i, name] of TAGS_A_DONE.entries()) {
      await expect(tags.nth(i)).toHaveAccessibleName(name);
      await expect(tags.nth(i)).toHaveAttribute("data-state", "done");
    }
    expect(await markerSlot(page)).toBeCloseTo(6.5, 1);
    expect(await storedSets(page)).toHaveLength(18);
  });

  test("320 px: Bytt til fits, with no sideways scroll and no small controls", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await startSession(page);
    await walkTo(page, 1);
    await expect(switchButton(page, "Skulderpress")).toBeVisible();
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    expect(await scrollsSideways(page)).toBe(false);
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("room progress, docked at 1280 × 800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the end Edge chip hides when the stations past the end are all done", async ({ page }) => {
    // At 1024 px the docked panel leaves a 664 px room view: the cable station is past its end.
    await page.setViewportSize({ width: 1024, height: 800 });
    await startSession(page);
    await expect(page.locator(".edge-chip-end")).toHaveText("1 til");
    // The cable station done; the newest Set at the bench, so the camera starts at the door end.
    await seedSets(page, [
      [TRICEPS, 3],
      [BENCH, 1],
    ]);
    await page.reload();
    await expect(sheet(page, "Benkpress")).toBeVisible();
    await expect(stationTag(page, 4)).toHaveAttribute("data-state", "done");
    await expect(page.locator(".room-edge-fade-end")).toHaveCount(1);
    await expect(page.locator(".edge-chip")).toHaveCount(0);
  });

  test("all done: every tag ferdig, NESTE over the Garderobe, the header and the docked panel say so", async ({
    page,
  }) => {
    await startSession(page);
    await seedSets(
      page,
      EXERCISES_A.map((id) => [id, 3] as const),
    );
    await page.reload();
    await expect(sheet(page, "Triceps pushdown").getByText("Sett 4 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    await expect(page.getByText(ui["rom.progress.done"], { exact: true })).toBeVisible();
    await expect(page.getByText(PROGRESS_1)).toHaveCount(0);
    for (const [i, name] of TAGS_A_DONE.entries()) await expect(stationTag(page, i)).toHaveAccessibleName(name);
    await expect(page.locator(".station-tag-badge[data-state=done]")).toHaveCount(5);
    await expect(marker(page)).toHaveAttribute("data-at", "garderobe");
    expect(await markerSlot(page)).toBeCloseTo(6.5, 1);
    await expect(marker(page)).toBeInViewport();
    // Under the Garderobe sign, never hidden by it.
    const [markerBox, signBox] = [
      (await marker(page).boundingBox())!,
      (await page.locator(".garderobe-sign").boundingBox())!,
    ];
    expect(markerBox.y).toBeGreaterThanOrEqual(signBox.y + signBox.height);
    expect(await axeViolations(page)).toEqual([]);

    // Walking to the Garderobe, the docked panel points at it; with every Exercise done the
    // arrival finishes at once, with no question (Story 1.10).
    await garderobe(page).click();
    const panel = sheet(page, `${ui["logging.docked.next"]} ${ui["logging.docked.garderobe"]}`);
    await expect(panel.getByText(ui["logging.docked.finish"], { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: /^Økt fullført!/ })).toBeFocused();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
