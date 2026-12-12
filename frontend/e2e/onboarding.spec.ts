// Story 2.1: the onboarding frame and Step 1 Konto. Uses the plain Playwright `test` (not
// ./fixtures), because these specs are about a fresh install meeting onboarding.
import { expect, test, type Page } from "@playwright/test";
import buddy from "../../content/buddy.nb.json" with { type: "json" };
import { axeViolations, smallControls, ui } from "./views";

const PENDING_LINE = buddy.lines.find((l) => l.category === "account-pending")!.text;
const stepOf = (n: number) => ui["onboarding.step-of"].replace("{n}", String(n)).replace("{total}", "6");
const title = (name: string) => `${name} – ${ui["app.name"]}`;
const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const next = (page: Page) => page.getByRole("button", { name: ui["onboarding.next"], exact: true });
const back = (page: Page) => page.getByRole("button", { name: ui["a11y.back"], exact: true });
const email = (page: Page) => page.getByLabel(ui["onboarding.account.email"]);
const tabs = (page: Page) => page.getByRole("navigation", { name: ui["tab.nav.label"] });

async function open(page: Page) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
}

/** Every record count the plan stores hold, straight from IndexedDB. */
const counts = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ splits: number; workouts: number; outbox: string }>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["splits", "workouts", "outbox"], "readonly");
          const splits = tx.objectStore("splits").count();
          const workouts = tx.objectStore("workouts").count();
          const outbox = tx.objectStore("outbox").getAll();
          tx.oncomplete = () => {
            idb.close();
            resolve({
              splits: splits.result,
              workouts: workouts.result,
              outbox: JSON.stringify(outbox.result),
            });
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

async function toStep(page: Page, step: number) {
  await open(page);
  await email(page).fill("john@example.no");
  for (let n = 1; n < step; n++) await next(page).click();
  await expect(heading(page, ui[`onboarding.step.${step as 3}`])).toBeVisible();
}

test.describe("onboarding frame", () => {
  test("a fresh install opens Step 1 full screen with no plan seeded", async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle(title(ui["onboarding.step.1"]));
    await expect(page.getByText(stepOf(1), { exact: true })).toBeVisible();
    await expect(tabs(page)).toHaveCount(0);
    await expect(back(page)).toHaveCount(0);
    await expect(page.getByRole("group", { name: ui["onboarding.account.legend"] })).toBeVisible();
    expect(await counts(page)).toMatchObject({ splits: 0, workouts: 0 });
  });

  test("other app routes also lead to onboarding", async ({ page }) => {
    for (const path of ["/plan", "/rom"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/onboarding$/);
      await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
    }
  });

  test("a valid email moves to Step 2: focus, title, one status, and no outbox entry", async ({ page }) => {
    await open(page);
    await email(page).fill("  john@example.no ");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await expect(page).toHaveTitle(title(ui["onboarding.step.2"]));
    await expect(page.getByText(stepOf(2), { exact: true })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(PENDING_LINE);
    expect((await counts(page)).outbox).not.toContain("john@example.no");
  });

  test("a missing email focuses the field and shows the line", async ({ page }) => {
    await open(page);
    await next(page).click();
    await expect(email(page)).toBeFocused();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(ui["onboarding.account.missing"])).toBeVisible();
    await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
    // The line goes once the email is fixed.
    await email(page).fill("john@example.no");
    await expect(page.getByText(ui["onboarding.account.missing"])).toHaveCount(0);
  });

  test("an invalid email is flagged on blur, wired for screen readers", async ({ page }) => {
    await open(page);
    await email(page).fill("john@");
    await email(page).blur();
    const line = page.getByText(ui["onboarding.account.invalid"], {
      exact: true,
    });
    await expect(line).toBeVisible();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    await expect(email(page)).toHaveAttribute("aria-describedby", (await line.getAttribute("id")) ?? "");
    await next(page).click();
    await expect(email(page)).toBeFocused();
    await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
  });

  test("the caption and a plain email field (autocomplete, no password) are there", async ({ page }) => {
    await open(page);
    await expect(page.getByText(ui["onboarding.account.caption"], { exact: true })).toBeVisible();
    await expect(email(page)).toHaveAttribute("autocomplete", "email");
    await expect(page.locator("input[type=password]")).toHaveCount(0);
  });

  test("Back keeps the answers; Step 1 has no Back", async ({ page }) => {
    await toStep(page, 3);
    await back(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await back(page).click();
    await expect(heading(page, ui["onboarding.step.1"])).toBeFocused();
    await expect(email(page)).toHaveValue("john@example.no");
    await expect(back(page)).toHaveCount(0);
  });

  test("a reload resumes at the same step with the email kept", async ({ page }) => {
    await toStep(page, 3);
    await page.reload();
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    await expect(page.getByText(stepOf(3), { exact: true })).toBeVisible();
    await expect(page).toHaveTitle(title(ui["onboarding.step.3"]));
    await page.goto("/");
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    await back(page).click();
    await back(page).click();
    await expect(email(page)).toHaveValue("john@example.no");
  });

  test("works offline", async ({ page, context }) => {
    await open(page);
    await context.setOffline(true);
    await email(page).fill("john@example.no");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await context.setOffline(false);
  });

  test("the last step finishes onboarding: plan seeded, Hjem, never shown again", async ({ page }) => {
    await toStep(page, 6);
    await next(page).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByText(ui["hjem.next"].replace("{workout}", "Helkropp A"), {
        exact: true,
      }),
    ).toBeVisible();
    await expect(tabs(page)).toBeVisible();
    expect(await counts(page)).toMatchObject({ splits: 1, workouts: 2 });
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/$/);
    await page.reload();
    await expect(page).toHaveURL(/\/$/);
  });

  test("an install that already has a plan keeps Hjem", async ({ page }) => {
    await toStep(page, 6);
    await next(page).click();
    await expect(page).toHaveURL(/\/$/);
    // A device with a plan but no onboarding flag (an install from before Story 2.1).
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onsuccess = () => {
            const tx = open.result.transaction("deviceSettings", "readwrite");
            tx.objectStore("deviceSettings").delete("onboardingCompleted");
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          };
        }),
    );
    await page.goto("/");
    await expect(page.getByRole("button", { name: new RegExp(ui["hjem.start"], "i") })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("onboarding accessibility", () => {
  test("Step 1 and a later step pass axe, with 44 px controls and no sideways scroll at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    await email(page).fill("john@");
    await email(page).blur();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await email(page).fill("john@example.no");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });
});
