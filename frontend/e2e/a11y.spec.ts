import { expect } from "@playwright/test";
import { test } from "./fixtures";
import { VIEWS, axeViolations, ui } from "./views";

// Utseende and Innstillinger are long: at 320 × 640 the sticky Tab bar half-covers a control at the
// bottom edge, which axe's target-size rule counts as small. `utseende.spec.ts` and
// `innstillinger.spec.ts` check them at 320 px without the Tab bar (the Tab bar is checked on
// every tab view).
const OWN_320_CHECK = ["/buddy/utseende", "/buddy/innstillinger"];

for (const view of VIEWS) {
  for (const width of [320, 1280]) {
    if (width === 320 && OWN_320_CHECK.includes(view.path)) continue;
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

test("/plan has no violations with the Exercise library sheet open at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/plan");
  await page.getByRole("button", { name: ui["plan.add.label"].replace("{workout}", "Helkropp A"), exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});
