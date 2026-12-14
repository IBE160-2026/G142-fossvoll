// Story 7.3: Premium as a mock-up. Uses the onboarded-device `test`.
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import { axeViolations, smallControls, ui } from "./views";

const item = (id: string) => ui[`premium.item.${id}` as "premium.item.sofa"];
const premiumSwatch = (page: Page, legend: string, id: string) =>
  page.getByRole("button", { name: `${legend}: ${item(id)} – Premium`, exact: true });

/** The RoomColors and BuddyLook rows and the outbox size, straight from IndexedDB. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ room: unknown; look: unknown; outbox: number }>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["roomColors", "buddyLook", "outbox"], "readonly");
          const room = tx.objectStore("roomColors").get("room-colors");
          const look = tx.objectStore("buddyLook").get("buddy-look");
          const outbox = tx.objectStore("outbox").count();
          tx.oncomplete = () => {
            idb.close();
            resolve({ room: room.result ?? null, look: look.result ?? null, outbox: outbox.result });
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

/** The Speech box (the status region repeats the line for screen readers, so scope to the box). */
const speech = (page: Page) => page.locator(".rpg-box", { hasText: ui["premium.line"] });

test.describe("Premium view (Story 7.3)", () => {
  test("shows the Premium card with three rows and the PREMIUM tag, and no Speech box yet", async ({ page }) => {
    await page.goto("/buddy");
    await page.getByRole("link", { name: ui["buddy.menu.premium"], exact: true }).click();
    await expect(page).toHaveURL(/\/buddy\/premium$/);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.premium.title"] })).toBeVisible();
    await expect(page).toHaveTitle(`${ui["screen.premium.title"]} – ${ui["app.name"]}`);
    const card = page.getByRole("region", { name: ui["premium.card.list"] });
    await expect(card.getByRole("listitem")).toHaveText([
      ui["premium.card.ai"],
      ui["premium.card.clothes"],
      ui["premium.card.room"],
    ]);
    const tag = card.getByText(ui["premium.tag"], { exact: true });
    await expect(tag).toBeVisible();
    expect(await tag.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(245, 156, 132)");
    await expect(speech(page)).toHaveCount(0);
  });

  test("its action shows the Speech box and nothing can be bought", async ({ page }) => {
    await page.goto("/buddy/premium");
    const before = await stored(page);
    await page.getByRole("button", { name: ui["premium.action"], exact: true }).click();
    await expect(speech(page)).toBeVisible();
    await page.getByRole("button", { name: ui["premium.action"], exact: true }).click();
    await expect(speech(page)).toHaveCount(1);
    expect(await stored(page)).toEqual(before);
  });

  test("fits 320 px with no small controls and no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/buddy/premium");
    await page.getByRole("button", { name: ui["premium.action"], exact: true }).click();
    await expect(speech(page)).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("Premium Swatches (Story 7.3)", () => {
  test("Rommet offers patterns and furniture with the tag, and a tap opens Premium and saves nothing", async ({ page }) => {
    await page.goto("/buddy/rommet");
    const wall = ui["rommet.legend.wall"];
    const floor = ui["rommet.legend.floor"];
    const furniture = ui["rommet.legend.furniture"];
    await expect(premiumSwatch(page, wall, "tapet")).toBeVisible();
    await expect(premiumSwatch(page, wall, "striper")).toBeVisible();
    await expect(premiumSwatch(page, floor, "fliser")).toBeVisible();
    await expect(premiumSwatch(page, floor, "parkett")).toBeVisible();
    for (const id of ["sofa", "stol", "tv"]) await expect(premiumSwatch(page, furniture, id)).toBeVisible();
    await expect(page.getByRole("group", { name: furniture }).locator(".premium-tag")).toHaveCount(3);
    const tagLabel = page.getByRole("group", { name: furniture }).locator(".premium-tag").first();
    expect(await tagLabel.evaluate((el) => getComputedStyle(el, "::before").content)).toBe(`"${ui["premium.tag"]}"`);
    expect(await tagLabel.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(245, 156, 132)");
    const box = await premiumSwatch(page, wall, "tapet").boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);

    const before = await stored(page);
    const fillsBefore = await page.locator(".room-scene svg path").evaluateAll((ps) => ps.map((p) => getComputedStyle(p).fill));
    await premiumSwatch(page, floor, "fliser").click();
    await expect(page).toHaveURL(/\/buddy\/premium$/);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.premium.title"] })).toBeVisible();
    expect(await stored(page)).toEqual(before);

    await page.goBack();
    await expect(premiumSwatch(page, wall, "tapet")).toHaveAttribute("aria-label", "Vegg: Tapet – Premium");
    expect(await page.locator(".room-scene svg path").evaluateAll((ps) => ps.map((p) => getComputedStyle(p).fill))).toEqual(fillsBefore);
  });

  test("Utseende offers clothes with the tag, and a tap opens Premium and saves nothing", async ({ page }) => {
    await page.goto("/buddy/utseende");
    const clothes = ui["utseende.legend.clothes"];
    for (const id of ["caps", "tskjorte", "hettegenser"]) await expect(premiumSwatch(page, clothes, id)).toBeVisible();
    await expect(page.getByRole("group", { name: clothes }).locator(".premium-tag")).toHaveCount(3);
    const before = await stored(page);
    await premiumSwatch(page, clothes, "caps").click();
    await expect(page).toHaveURL(/\/buddy\/premium$/);
    expect(await stored(page)).toEqual(before);
  });
});
