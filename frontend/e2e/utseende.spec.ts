// Story 7.1: the Buddy tab and Buddy → Utseende. Uses the onboarded-device `test`.
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import { buddy, startButton } from "./room";
import { axeViolations, smallControls, ui } from "./views";

const optionName = (id: string) => ui[`onboarding.buddy.option.${id}` as "onboarding.buddy.option.fersken"];
const legendOf = (id: string) => ui[`onboarding.buddy.legend.${id}` as "onboarding.buddy.legend.skin"];
const swatch = (page: Page, legend: string, option: string, selected = false) =>
  page.getByRole("button", { name: `${legend}: ${option}${selected ? ", valgt" : ""}`, exact: true });
const LAVENDEL_BASE = "rgb(220, 208, 245)";
const FERSKEN_BASE = "rgb(246, 180, 140)";

/** The computed fill of every path of the first Buddy image on the page. */
const buddyFills = (page: Page) =>
  buddy(page)
    .first()
    .locator("path")
    .evaluateAll((paths) => paths.map((p) => `${getComputedStyle(p).fill}|${p.getAttribute("d")}`));
const hasSkin = async (page: Page, base: string) => (await buddyFills(page)).some((f) => f.startsWith(base));

/** The BuddyLook row and the BuddyLook entries in the outbox, straight from IndexedDB. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ look: Record<string, unknown> | null; outbox: number }>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["buddyLook", "outbox"], "readonly");
          const look = tx.objectStore("buddyLook").get("buddy-look");
          const outbox = tx.objectStore("outbox").getAll();
          tx.oncomplete = () => {
            idb.close();
            resolve({
              look: look.result ?? null,
              outbox: outbox.result.filter((e: { type: string }) => e.type === "BuddyLook").length,
            });
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

const clearLook = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction("buddyLook", "readwrite");
          tx.objectStore("buddyLook").clear();
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

test.describe("Buddy tab (Story 7.1)", () => {
  test("shows Buddy at 6× in the room above the four Menu rows, in order", async ({ page }) => {
    await page.goto("/buddy");
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.buddy.title"] })).toHaveCount(1);
    const box = await buddy(page).boundingBox();
    expect(box?.width).toBe(144);
    expect(box?.height).toBe(192);
    const rows = page.getByRole("navigation", { name: ui["buddy.menu.label"] }).getByRole("link");
    await expect(rows).toHaveText([
      ui["buddy.menu.utseende"],
      ui["buddy.menu.rommet"],
      ui["buddy.menu.innstillinger"],
      ui["buddy.menu.premium"],
    ]);
    const rowBox = await rows.first().boundingBox();
    const buddyBox = await buddy(page).boundingBox();
    expect(rowBox!.y).toBeGreaterThan(buddyBox!.y + buddyBox!.height);
  });

  test("Rommet opens its screen and Premium its placeholder", async ({ page }) => {
    for (const [row, title] of [
      [ui["buddy.menu.rommet"], ui["screen.rommet.title"]],
      [ui["buddy.menu.premium"], ui["screen.premium.title"]],
    ] as const) {
      await page.goto("/buddy");
      await page.getByRole("link", { name: row, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page).toHaveTitle(`${title} – ${ui["app.name"]}`);
    }
    // Premium stays a placeholder until Story 7.3.
    await expect(page.getByText(ui["buddy.coming-soon"], { exact: true })).toBeVisible();
  });

  test("Utseende opens from its row with its own heading and title", async ({ page }) => {
    await page.goto("/buddy");
    await page.getByRole("link", { name: ui["buddy.menu.utseende"], exact: true }).click();
    await expect(page).toHaveURL(/\/buddy\/utseende$/);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.utseende.title"] })).toBeVisible();
    await expect(page).toHaveTitle(`${ui["screen.utseende.title"]} – ${ui["app.name"]}`);
  });
});

test.describe("Utseende (Story 7.1)", () => {
  test("shows the saved look selected and offers no clothes or name field", async ({ page }) => {
    await page.goto("/buddy/utseende");
    await expect(swatch(page, legendOf("skin"), optionName("fersken"), true)).toBeVisible();
    await expect(page.getByLabel(ui["onboarding.buddy.name.label"])).toHaveCount(0);
    expect(await hasSkin(page, FERSKEN_BASE)).toBe(true);
  });

  test("a tap previews at once, saves one outbox entry, survives a reload, and shows on Hjem and in the Gym Room", async ({ page }) => {
    await page.goto("/buddy/utseende");
    const before = (await stored(page)).outbox;
    await swatch(page, legendOf("skin"), optionName("lavendel")).click();
    await expect(swatch(page, legendOf("skin"), optionName("lavendel"), true)).toBeVisible();
    expect(await hasSkin(page, LAVENDEL_BASE)).toBe(true);
    await expect.poll(async () => (await stored(page)).look?.skin).toBe("lavendel");
    expect((await stored(page)).outbox).toBe(before + 1);

    await page.reload();
    await expect(swatch(page, legendOf("skin"), optionName("lavendel"), true)).toBeVisible();
    expect(await hasSkin(page, LAVENDEL_BASE)).toBe(true);
    expect(await hasSkin(page, FERSKEN_BASE)).toBe(false);

    await page.goto("/");
    await expect(buddy(page)).toBeVisible();
    expect(await hasSkin(page, LAVENDEL_BASE)).toBe(true);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(buddy(page).first()).toBeVisible();
    expect(await hasSkin(page, LAVENDEL_BASE)).toBe(true);
  });

  test("tapping the option that is already selected writes nothing", async ({ page }) => {
    await page.goto("/buddy/utseende");
    await swatch(page, legendOf("skin"), optionName("lys")).click();
    await expect.poll(async () => (await stored(page)).look?.skin).toBe("lys");
    const outbox = (await stored(page)).outbox;
    await swatch(page, legendOf("skin"), optionName("lys"), true).click();
    await page.waitForTimeout(200);
    expect((await stored(page)).outbox).toBe(outbox);
  });

  test("several taps in a row all land, and the last one wins", async ({ page }) => {
    await page.goto("/buddy/utseende");
    await swatch(page, legendOf("skin"), optionName("gyllen")).click();
    await swatch(page, legendOf("hair-color"), optionName("blond")).click();
    await swatch(page, legendOf("glasses"), optionName("on")).click();
    await swatch(page, legendOf("skin"), optionName("dyp-brun")).click();
    await expect
      .poll(async () => (await stored(page)).look)
      .toMatchObject({ skin: "dyp-brun", hairColor: "blond", glasses: true });
  });

  test("an install with no BuddyLook row shows the defaults, and the first tap creates the row", async ({ page }) => {
    await page.goto("/");
    await clearLook(page);
    await page.goto("/buddy/utseende");
    await expect(swatch(page, legendOf("skin"), optionName("fersken"), true)).toBeVisible();
    expect((await stored(page)).look).toBeNull();
    await swatch(page, legendOf("shoes"), optionName("mynte")).click();
    await expect.poll(async () => (await stored(page)).look?.shoes).toBe("mynte");
  });

  test("fits 320 px with no small controls and no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/buddy/utseende");
    await expect(swatch(page, legendOf("skin"), optionName("fersken"), true)).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    // The sticky Tab bar covers whatever is at the bottom edge while the page scrolls, and axe's
    // target-size rule counts a half-covered swatch as small. The picker is checked without it
    // (the Tab bar has its own checks on every tab view).
    await page.addStyleTag({ content: `[aria-label="${ui["tab.nav.label"]}"] { display: none !important; }` });
    expect(await axeViolations(page)).toEqual([]);
    await page.goto("/buddy");
    await expect(buddy(page)).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
  });
});
