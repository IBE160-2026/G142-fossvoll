import { expect, type Page } from "@playwright/test";
import { deviceSetting, pending } from "./account-flows";
import { test } from "./fixtures";
import { axeViolations, smallControls, ui } from "./views";

const scale = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const storedScale = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string | undefined>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const get = idb.transaction("userSettings", "readonly").objectStore("userSettings").get("user-settings");
          get.onsuccess = () => {
            idb.close();
            resolve(get.result?.effortScale);
          };
          get.onerror = () => reject(get.error);
        };
      }),
  );

test.describe("Innstillinger (Story 5.1)", () => {
  test("the Buddy tab's Menu row opens Innstillinger", async ({ page }) => {
    await page.goto("/buddy");
    await page.getByRole("link", { name: ui["buddy.menu.innstillinger"], exact: true }).click();
    await expect(page).toHaveURL(/\/buddy\/innstillinger$/);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.innstillinger.title"] })).toBeVisible();
    await expect(page).toHaveTitle(`${ui["screen.innstillinger.title"]} – ${ui["app.name"]}`);
  });

  test("defaults to Lett/middels/tung, explains every option, and keeps a pick across reload", async ({ page }) => {
    await page.goto("/buddy/innstillinger");
    await expect(scale(page, ui["innstillinger.effort.light-medium-heavy"])).toHaveAttribute("aria-checked", "true");
    for (const id of ["rpe", "light-medium-heavy", "one-to-ten"] as const) {
      await expect(page.getByText(ui[`innstillinger.effort.${id}.help`], { exact: true })).toBeVisible();
    }
    expect(await storedScale(page)).toBeUndefined();

    await scale(page, ui["innstillinger.effort.rpe"]).click();
    await expect(scale(page, ui["innstillinger.effort.rpe"])).toHaveAttribute("aria-checked", "true");
    expect(await storedScale(page)).toBe("rpe");
    await page.reload();
    await expect(scale(page, ui["innstillinger.effort.rpe"])).toHaveAttribute("aria-checked", "true");
  });

  test("fits 320 px with no small controls and no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/buddy/innstillinger");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
    await page.goto("/buddy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });

  const sw = (page: Page, name: string) => page.getByRole("switch", { name, exact: true });
  const LYD = ui["innstillinger.sound.label"];
  const VIBRASJON = ui["innstillinger.vibration.label"];
  const ANIMASJONER = ui["innstillinger.animations.label"];

  test("Lyd, Vibrasjon and Animasjoner are switches with På/Av that apply at once, stay on this phone and survive reload", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/buddy/innstillinger");
    for (const name of [LYD, VIBRASJON, ANIMASJONER]) await expect(sw(page, name)).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("region", { name: ui["innstillinger.device.title"], exact: true }).locator(".toggle-state")).toHaveText(["På", "På", "På"]);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
    const waiting = await pending(page);

    await sw(page, LYD).click();
    await expect(sw(page, LYD)).toHaveAttribute("aria-checked", "false");
    await sw(page, VIBRASJON).click();
    await sw(page, ANIMASJONER).click();
    await expect(page.getByRole("region", { name: ui["innstillinger.device.title"], exact: true }).locator(".toggle-state")).toHaveText(["Av", "Av", "Av"]);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    expect([await deviceSetting(page, "sound"), await deviceSetting(page, "vibration"), await deviceSetting(page, "animations")]).toEqual([false, false, false]);
    expect(await pending(page)).toBe(waiting);

    await page.reload();
    for (const name of [LYD, VIBRASJON, ANIMASJONER]) await expect(sw(page, name)).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  });

  test("Animasjoner follows the system's reduced motion until picked, and På overrides it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/buddy/innstillinger");
    await expect(sw(page, ANIMASJONER)).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await sw(page, ANIMASJONER).click();
    await expect(sw(page, ANIMASJONER)).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
    expect(await deviceSetting(page, "animations")).toBe(true);
  });

  test("Vibrasjon is hidden where the browser cannot vibrate", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "vibrate", { value: undefined, configurable: true }));
    await page.goto("/buddy/innstillinger");
    await expect(sw(page, LYD)).toBeVisible();
    await expect(sw(page, VIBRASJON)).toHaveCount(0);
  });

  test("Styrespak defaults to Venstre and saves Høyre on this phone only", async ({ page }) => {
    await page.goto("/buddy/innstillinger");
    await expect(scale(page, ui["innstillinger.joystick.left"])).toHaveAttribute("aria-checked", "true");
    const waiting = await pending(page);
    await scale(page, ui["innstillinger.joystick.right"]).click();
    await expect(scale(page, ui["innstillinger.joystick.right"])).toHaveAttribute("aria-checked", "true");
    expect(await deviceSetting(page, "joystickSide")).toBe("right");
    expect(await pending(page)).toBe(waiting);
    await page.reload();
    await expect(scale(page, ui["innstillinger.joystick.right"])).toHaveAttribute("aria-checked", "true");
  });

  test("the Personvern note says what is stored, where, and what the AI provider gets", async ({ page }) => {
    await page.goto("/buddy/innstillinger");
    await expect(page.getByRole("heading", { level: 2, name: ui["innstillinger.privacy.title"] })).toBeVisible();
    await expect(page.getByText(ui["innstillinger.privacy.stored"], { exact: true })).toBeVisible();
    await expect(page.getByText(ui["innstillinger.privacy.ai"], { exact: true })).toBeVisible();
  });
});
