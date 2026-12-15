// Story 8.5: the privacy note at `/personvern`, linked from Step 1 and from Innstillinger. Plain
// Playwright `test`: it starts on a phone that has not onboarded. No age question exists (decision
// of 2026-12-14), and no account is ever made here.
import { expect, test, type Page } from "@playwright/test";
import { deviceSetting } from "./account-flows";
import { finishOnboarding, mockRegister } from "./fixtures";
import { axeViolations, smallControls, ui } from "./views";

const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const email = (page: Page) => page.getByLabel(ui["onboarding.account.email"]);
const noteTitle = (page: Page) => page.getByRole("heading", { level: 1, name: ui["screen.personvern.title"], exact: true });

/** Every line of the note, as the User reads it (the buttons are quoted by their real names). */
const NOTE_LINES = [
  ui["personvern.intro"],
  ui["personvern.stored.goals"],
  ui["personvern.stored.training"],
  ui["personvern.stored.buddy"],
  ui["personvern.stored.email"],
  ui["personvern.stored.push"],
  ui["personvern.where.phone"],
  ui["personvern.where.server"],
  ui["personvern.who.intro"],
  ui["personvern.who.supabase"],
  ui["personvern.who.railway"],
  ui["personvern.who.openrouter"],
  ui["personvern.who.resend"],
  ui["personvern.who.push"],
  ui["personvern.keep.server"],
  ui["personvern.keep.phone"],
  ui["personvern.keep.reset"],
  ui["personvern.rights.download"].replace("{button}", ui["account.export.open"]),
  ui["personvern.rights.delete"].replace("{button}", ui["account.delete.open"]),
  ui["personvern.rights.remove"].replace("{button}", ui["account.remove.open"]),
];

async function openStep1(page: Page) {
  await mockRegister(page);
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("heading", { level: 1, name: ui["onboarding.step.1"] })).toBeVisible();
}

test.describe("Personvern (Story 8.5)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("Step 1 has no age question, and the link opens the note and back keeps the e-mail", async ({ page }) => {
    await openStep1(page);
    await expect(page.getByText(/alder|år gammel|aldersgrense/i)).toHaveCount(0);
    await expect(page.getByRole("checkbox")).toHaveCount(0);

    await email(page).fill("john@example.no");
    await link(page, ui["onboarding.account.privacy"]).click();
    await expect(page).toHaveURL(/\/personvern$/);
    await expect(noteTitle(page)).toBeVisible();
    await expect(page).toHaveTitle(`${ui["screen.personvern.title"]} – ${ui["app.name"]}`);

    await page.getByRole("button", { name: ui["personvern.back"], exact: true }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole("heading", { level: 1, name: ui["onboarding.step.1"] })).toBeVisible();
    await expect(email(page)).toHaveValue("john@example.no");
    // Nothing was made or stored by looking at the note.
    expect(await deviceSetting(page, "onboardingCompleted")).not.toBe(true);
  });

  test("the note names every processor, what each gets, how long data is kept, and the real button names", async ({ page }) => {
    await page.goto("/personvern");
    await expect(noteTitle(page)).toBeVisible();
    for (const line of NOTE_LINES) await expect(page.getByText(line, { exact: true })).toBeVisible();
    for (const name of ["Supabase", "Railway", "OpenRouter", "Resend"]) {
      await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(1);
    }
    await expect(page.getByText("Vest-Europa")).toBeVisible();
    // The decisions: no contact address, no age.
    await expect(page.locator("a[href^='mailto:']")).toHaveCount(0);
    await expect(page.getByText(/@/)).toHaveCount(0);
  });

  test("a direct visit has Back to Hjem, which sends an unfinished onboarding to Step 1", async ({ page }) => {
    await mockRegister(page);
    await page.goto("/personvern");
    await page.getByRole("button", { name: ui["personvern.back"], exact: true }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
  });

  test("Innstillinger links to the note, and Back returns there", async ({ page }) => {
    await mockRegister(page);
    await page.goto("/");
    await expect(page).toHaveURL(/\/onboarding$/);
    await finishOnboarding(page);
    await page.goto("/buddy/innstillinger");
    await expect(page.getByRole("heading", { level: 2, name: ui["innstillinger.privacy.title"] })).toBeVisible();
    await expect(page.getByText(ui["innstillinger.privacy.summary"], { exact: true })).toBeVisible();
    await link(page, ui["innstillinger.privacy.link"]).click();
    await expect(page).toHaveURL(/\/personvern$/);
    await expect(noteTitle(page)).toBeVisible();
    await page.getByRole("button", { name: ui["personvern.back"], exact: true }).click();
    await expect(page).toHaveURL(/\/buddy\/innstillinger$/);
  });

  test("fits 320 px: no scroll sideways, no small control, no axe violation", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/personvern");
    await expect(noteTitle(page)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("opens offline on a phone that has not onboarded", async ({ page, context }) => {
    await page.goto("/personvern");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (navigator.serviceWorker.controller) return;
      await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
    });
    await context.setOffline(true);
    const response = await page.reload();
    expect(response?.fromServiceWorker()).toBe(true);
    await expect(noteTitle(page)).toBeVisible();
    await expect(page.getByText(ui["personvern.who.resend"], { exact: true })).toBeVisible();
  });
});
