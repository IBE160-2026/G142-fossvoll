// Story 7.2: Buddy → Rommet. Uses the onboarded-device `test`.
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import { buddy, startButton } from "./room";
import { axeViolations, smallControls, ui } from "./views";

type Option = "kanelhost" | "pikselstua" | "skogshytta" | "baerkveld" | "nattokt";
const optionName = (id: Option) => ui[`rommet.option.${id}`];
const WALL = ui["rommet.legend.wall"];
const FLOOR = ui["rommet.legend.floor"];
const swatch = (page: Page, legend: string, option: Option, selected = false) =>
  page.getByRole("button", { name: `${legend}: ${optionName(option)}${selected ? ", valgt" : ""}`, exact: true });

/** Wall and floor base colours as the browser computes them (tokens in DESIGN.md). */
const WALL_RGB: Record<Option, string> = {
  kanelhost: "rgb(196, 115, 74)",
  pikselstua: "rgb(252, 235, 210)",
  skogshytta: "rgb(46, 74, 58)",
  baerkveld: "rgb(104, 42, 72)",
  nattokt: "rgb(31, 40, 64)",
};
const FLOOR_RGB: Record<Option, string> = {
  kanelhost: "rgb(215, 156, 95)",
  pikselstua: "rgb(232, 185, 138)",
  skogshytta: "rgb(156, 102, 64)",
  baerkveld: "rgb(154, 85, 70)",
  nattokt: "rgb(106, 74, 54)",
};
const RIM_RGB = "rgb(255, 244, 228)";

/** The computed fill of every path of an SVG under `selector`. */
const fills = (page: Page, selector: string) =>
  page.locator(`${selector} path`).evaluateAll((paths) => paths.map((p) => getComputedStyle(p).fill));

/** The RoomColors row and the RoomColors entries in the outbox, straight from IndexedDB. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ room: Record<string, unknown> | null; outbox: number }>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["roomColors", "outbox"], "readonly");
          const room = tx.objectStore("roomColors").get("room-colors");
          const outbox = tx.objectStore("outbox").getAll();
          tx.oncomplete = () => {
            idb.close();
            resolve({
              room: room.result ?? null,
              outbox: outbox.result.filter((e: { type: string }) => e.type === "RoomColors").length,
            });
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

/** The rim as computed on the first Buddy and, in the Gym Room, the first station sprite. */
const buddyFilter = (page: Page) => buddy(page).first().evaluate((el) => getComputedStyle(el).filter);

test.describe("Rommet (Story 7.2)", () => {
  test("shows a live preview and five wall and five floor Swatches, Kanelhøst selected", async ({ page }) => {
    await page.goto("/buddy/rommet");
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.rommet.title"] })).toBeVisible();
    await expect(page).toHaveTitle(`${ui["screen.rommet.title"]} – ${ui["app.name"]}`);
    await expect(page.getByTestId("room-preview").getByRole("img", { name: ui["buddy.a11y.happy"] })).toBeVisible();
    await expect(page.getByRole("group", { name: WALL }).getByRole("button")).toHaveCount(5 + 2); // plus two Premium patterns (premium.spec.ts)
    await expect(page.getByRole("group", { name: FLOOR }).getByRole("button")).toHaveCount(5 + 2);
    await expect(swatch(page, WALL, "kanelhost", true)).toBeVisible();
    await expect(swatch(page, FLOOR, "kanelhost", true)).toBeVisible();
    await expect(swatch(page, WALL, "skogshytta")).toHaveAttribute("aria-label", "Vegg: Skogshytta");
    await expect(swatch(page, FLOOR, "nattokt")).toHaveAttribute("aria-label", "Gulv: Nattøkt");
    const fill = await fills(page, ".room-scene svg");
    expect(fill).toContain(WALL_RGB.kanelhost);
    expect(fill).toContain(FLOOR_RGB.kanelhost);
  });

  test("a tap previews at once, saves one outbox entry, survives a reload and shows on Hjem and in the Gym Room", async ({ page }) => {
    await page.goto("/buddy/rommet");
    const before = (await stored(page)).outbox;
    await swatch(page, WALL, "skogshytta").click();
    await expect(swatch(page, WALL, "skogshytta", true)).toBeVisible();
    await expect(swatch(page, FLOOR, "kanelhost", true)).toBeVisible();
    expect(await fills(page, ".room-scene svg")).toContain(WALL_RGB.skogshytta);
    await expect.poll(async () => (await stored(page)).room).toMatchObject({ wall: "skogshytta", floor: "kanelhost" });
    expect((await stored(page)).outbox).toBe(before + 1);
    await swatch(page, FLOOR, "nattokt").click();
    await expect.poll(async () => (await stored(page)).room).toMatchObject({ wall: "skogshytta", floor: "nattokt" });

    await page.reload();
    await expect(swatch(page, WALL, "skogshytta", true)).toBeVisible();
    await expect(swatch(page, FLOOR, "nattokt", true)).toBeVisible();

    await page.goto("/");
    await expect(buddy(page)).toBeVisible();
    const hjem = await fills(page, ".room-scene svg");
    expect(hjem).toContain(WALL_RGB.skogshytta);
    expect(hjem).toContain(FLOOR_RGB.nattokt);
    expect(hjem).not.toContain(WALL_RGB.kanelhost);

    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(buddy(page).first()).toBeVisible();
    const gym = await fills(page, ".room-viewport #room-tile");
    expect(gym).toContain(WALL_RGB.skogshytta);
    expect(gym).toContain(FLOOR_RGB.nattokt);
    expect(gym).not.toContain(WALL_RGB.kanelhost);
  });

  test("the window sky and the UI chrome stay as they are", async ({ page }) => {
    await page.goto("/");
    const chrome = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const sky = () => page.locator(".room-scene").getAttribute("data-sky");
    const [chromeBefore, skyBefore] = [await chrome(), await sky()];
    await page.goto("/buddy/rommet");
    await swatch(page, WALL, "nattokt").click();
    await swatch(page, FLOOR, "baerkveld").click();
    await expect.poll(async () => (await stored(page)).room).toMatchObject({ wall: "nattokt", floor: "baerkveld" });
    await page.goto("/");
    await expect(buddy(page)).toBeVisible();
    expect(await chrome()).toBe(chromeBefore);
    expect(await sky()).toBe(skyBefore);
    // Cards and buttons never read the room variables.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--room-wall"))).toBe("");
    expect(await page.evaluate(() => getComputedStyle(document.querySelector("main")!).getPropertyValue("--room-wall"))).toBe("");
  });

  test("the rim follows the wall and floor independently: on for a dark one, off for two light ones", async ({ page }) => {
    await page.goto("/buddy/rommet");
    expect(await buddyFilter(page)).toBe("none");
    await swatch(page, WALL, "pikselstua").click();
    await swatch(page, FLOOR, "pikselstua").click();
    await expect(page.locator(".room-scene")).toHaveAttribute("data-rim", "off");
    expect(await buddyFilter(page)).toBe("none");
    // A dark floor under a light wall, then a dark wall under a light floor.
    await swatch(page, FLOOR, "nattokt").click();
    await expect(page.locator(".room-scene")).toHaveAttribute("data-rim", "on");
    expect(await buddyFilter(page)).toContain(RIM_RGB);
    await swatch(page, FLOOR, "pikselstua").click();
    await expect(page.locator(".room-scene")).toHaveAttribute("data-rim", "off");
    await swatch(page, WALL, "baerkveld").click();
    await expect(page.locator(".room-scene")).toHaveAttribute("data-rim", "on");
    expect(await buddyFilter(page)).toContain(RIM_RGB);
    await expect.poll(async () => (await stored(page)).room).toMatchObject({ wall: "baerkveld", floor: "pikselstua" });
  });

  test("in the Gym Room the rim is on Buddy and every station, and the Garderobe sign stays a cream box", async ({ page }) => {
    await page.goto("/buddy/rommet");
    await swatch(page, WALL, "nattokt").click();
    await expect.poll(async () => (await stored(page)).room).toMatchObject({ wall: "nattokt" });
    await page.goto("/");
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(buddy(page).first()).toBeVisible();
    await expect(page.locator(".room-viewport")).toHaveAttribute("data-rim", "on");
    expect(await buddyFilter(page)).toContain(RIM_RGB);
    const stations = page.locator(".station-sprite");
    expect(await stations.count()).toBeGreaterThan(0);
    for (const filter of await stations.evaluateAll((els) => els.map((el) => getComputedStyle(el).filter))) {
      expect(filter).toContain(RIM_RGB);
    }
    const sign = page.getByRole("button", { name: ui["rom.garderobe.name"], exact: true });
    await expect(sign).toBeVisible();
    expect(await sign.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(WALL_RGB.nattokt);
  });

  test("tapping the option that is already selected writes nothing", async ({ page }) => {
    await page.goto("/buddy/rommet");
    await swatch(page, FLOOR, "baerkveld").click();
    await expect.poll(async () => (await stored(page)).room?.floor).toBe("baerkveld");
    const outbox = (await stored(page)).outbox;
    await swatch(page, FLOOR, "baerkveld", true).click();
    await page.waitForTimeout(200);
    expect((await stored(page)).outbox).toBe(outbox);
  });

  test("an install with no RoomColors row shows the default room, and the first tap creates the row", async ({ page }) => {
    await page.goto("/buddy/rommet");
    await expect(swatch(page, WALL, "kanelhost", true)).toBeVisible();
    expect((await stored(page)).room).toBeNull();
    await swatch(page, WALL, "pikselstua").click();
    await expect.poll(async () => (await stored(page)).room).toMatchObject({ wall: "pikselstua", floor: "kanelhost" });
  });

  test("fits 320 px with no small controls and no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/buddy/rommet");
    await expect(swatch(page, WALL, "kanelhost", true)).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    // As in utseende.spec.ts: the sticky Tab bar can half-cover a Swatch at the bottom edge.
    await page.addStyleTag({ content: `[aria-label="${ui["tab.nav.label"]}"] { display: none !important; }` });
    expect(await axeViolations(page)).toEqual([]);
  });
});
