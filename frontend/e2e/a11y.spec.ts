import { expect } from "@playwright/test";
import { test } from "./fixtures";
import { VIEWS, axeViolations, ui } from "./views";

for (const view of VIEWS) {
  for (const width of [320, 1280]) {
    test(`${view.path} has no WCAG 2.2 AA violations at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 800 });
      await page.goto(view.path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

test("/komponenter has no violations with the Choice dialog open", async ({ page }) => {
  await page.goto("/komponenter");
  await page.getByRole("button", { name: ui["kit.dialog.open"] }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});
