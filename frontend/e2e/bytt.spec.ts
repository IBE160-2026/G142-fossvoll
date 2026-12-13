import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import { backButton, EXERCISES_A, NEXT_A, scrollsSideways, seedSets, startButton } from "./room";
import { axeViolations, smallControls, ui } from "./views";

const NEXT_B = ui["hjem.next"].replace("{workout}", "Helkropp B");
const OPEN_B = ui["hjem.open"].replace("{workout}", "Helkropp B");
const OPEN_A = ui["hjem.open"].replace("{workout}", "Helkropp A");
const switchLink = (page: Page) => page.getByRole("button", { name: ui["hjem.switch"], exact: true });
const picker = (page: Page) => page.getByRole("dialog", { name: ui["hjem.switch.title"] });
const row = (page: Page, name: string) => picker(page).getByRole("button", { name: new RegExp(`^${name}`) });

/** Every event of a type, straight from IndexedDB. */
const eventsOf = (page: Page, type: string) =>
  page.evaluate(
    (type) =>
      new Promise<{ id: string; data: Record<string, unknown> }[]>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const req = idb.transaction("events", "readonly").objectStore("events").getAll();
          req.onsuccess = () => {
            idb.close();
            resolve(req.result.filter((e) => e.type === type));
          };
        };
      }),
    type,
  );

test.describe("Bytt ▶ on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("opens the Velg økt sheet on the current choice; a pick changes the caption and focus returns", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    const box = await switchLink(page).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(startButton(page)).toBeInViewport({ ratio: 1 });

    await switchLink(page).click();
    await expect(picker(page)).toBeVisible();
    await expect(picker(page).getByRole("region", { name: ui["hjem.switch.plan"] })).toBeVisible();
    // No own Workouts yet: no "Dine økter".
    await expect(picker(page).getByRole("region", { name: ui["hjem.switch.own"] })).toHaveCount(0);
    await expect(row(page, "Helkropp A")).toBeFocused();
    await expect(row(page, "Helkropp A")).toContainText(ui["plan.next"]);
    await expect(row(page, "Helkropp A")).toHaveAttribute("aria-current", "true");
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);

    await row(page, "Helkropp B").click();
    await expect(picker(page)).toBeHidden();
    await expect(page.getByText(NEXT_B, { exact: true })).toBeVisible();
    await expect(switchLink(page)).toBeFocused();

    // Reopened, focus starts on the pick.
    await switchLink(page).click();
    await expect(row(page, "Helkropp B")).toBeFocused();
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("Esc, the close icon and an outside tap change nothing and return focus", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();

    await switchLink(page).click();
    await page.keyboard.press("Escape");
    await expect(picker(page)).toBeHidden();
    await expect(switchLink(page)).toBeFocused();

    await switchLink(page).click();
    await picker(page).getByRole("button", { name: ui["a11y.close"], exact: true }).click();
    await expect(picker(page)).toBeHidden();
    await expect(switchLink(page)).toBeFocused();

    await switchLink(page).click();
    await page.mouse.click(5, 5);
    await expect(picker(page)).toBeHidden();
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await expect(switchLink(page)).toBeFocused();
  });

  test("with an open Session the strip names it and Bytt is gone (A-6)", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await switchLink(page).click();
    await row(page, "Helkropp B").click();
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom/);
    // Leaving the room by address keeps the Session open (the back button on an empty one asks to close it).
    await page.goto("/");
    await expect(page.getByText(OPEN_B, { exact: true })).toBeVisible();
    await expect(page.getByText(NEXT_A, { exact: true })).toHaveCount(0);
    await expect(switchLink(page)).toHaveCount(0);
    // START ØKT reopens that same Session.
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom/);
    expect(await eventsOf(page, "SessionStarted")).toHaveLength(1);
  });

  test("an open rotation Session reads Pågår too", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom/);
    await page.goto("/");
    await expect(page.getByText(OPEN_A, { exact: true })).toBeVisible();
    await expect(switchLink(page)).toHaveCount(0);
  });

  test("keyboard only: a row is picked with Enter", async ({ page, browserName }) => {
    // Safari's Tab skips buttons unless the user turns that on, so this desktop-keyboard path is Chromium's.
    test.skip(browserName === "webkit", "Tab does not reach buttons in Safari by default");
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await switchLink(page).focus();
    await page.keyboard.press("Enter");
    await expect(row(page, "Helkropp A")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(row(page, "Helkropp B")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByText(NEXT_B, { exact: true })).toBeVisible();
  });

  test("START ØKT on a pick stores source switch; finishing it leaves the rotation's next Workout alone", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await switchLink(page).click();
    await row(page, "Helkropp B").click();
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(page.getByRole("heading", { level: 1, name: "Helkropp B" })).toBeVisible();
    const [started] = await eventsOf(page, "SessionStarted");
    expect(started.data).toMatchObject({ source: "switch", templateId: "workout.full-body-b" });

    await seedSets(page, [[EXERCISES_A[0], 2]]);
    await page.reload();
    await backButton(page).click();
    await page.getByRole("button", { name: ui["rom.finish-early.finish"], exact: true }).click();
    await page.getByRole("button", { name: new RegExp(`^${ui["finish.done"]}$`, "i") }).click({ timeout: 8000 });
    await expect(page).toHaveURL(/\/$/);
    expect(await eventsOf(page, "SessionFinished")).toHaveLength(1);
    // The switch finish never advanced the rotation: A is still next.
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  });

  test("without a pick the Session is a rotation Session", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    const [started] = await eventsOf(page, "SessionStarted");
    expect(started.data).toMatchObject({ source: "rotation" });
  });

  test("own Workouts are listed under Dine økter and startable", async ({ page }) => {
    await page.goto("/plan");
    await page.getByRole("button", { name: ui["plan.own.create"], exact: true }).click();
    const draft = page.getByRole("region", { name: ui["plan.own.draft.legend"], exact: true });
    await draft.getByRole("textbox", { name: ui["plan.own.name"] }).fill("Mine armer");
    await draft.getByRole("button", { name: ui["plan.add"], exact: true }).click();
    const sheet = page.getByRole("dialog", { name: ui["library.title"].replace("{workout}", "Mine armer") });
    await sheet
      .getByRole("button", { name: ui["library.add.item"].replace("{exercise}", "Hammercurl"), exact: true })
      .click();
    await sheet.getByRole("button", { name: ui["library.close"], exact: true }).click();
    await draft.getByRole("button", { name: ui["plan.own.save"], exact: true }).click();
    await expect(draft).toHaveCount(0);

    await page.goto("/");
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await switchLink(page).click();
    await expect(picker(page).getByRole("region", { name: ui["hjem.switch.own"] })).toBeVisible();
    await row(page, "Mine armer").click();
    await expect(page.getByText(ui["hjem.next"].replace("{workout}", "Mine armer"), { exact: true })).toBeVisible();
    await startButton(page).click();
    await expect(page.getByRole("heading", { level: 1, name: "Mine armer" })).toBeVisible();
    const [started] = await eventsOf(page, "SessionStarted");
    expect(started.data).toMatchObject({ source: "switch" });
  });
});

test("Bytt ▶ at 320 px: no sideways scroll, axe clean", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);
  expect(await smallControls(page)).toEqual([]);
  await switchLink(page).click();
  await expect(picker(page)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  expect(await scrollsSideways(page)).toBe(false);
});
