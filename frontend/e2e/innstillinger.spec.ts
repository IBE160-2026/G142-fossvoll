import { expect, type Page } from "@playwright/test";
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
});
