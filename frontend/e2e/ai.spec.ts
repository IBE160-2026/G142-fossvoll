// Story 6.5: the AI's personal touch, as the User meets it on Steps 5 and 6. Real backend (its mock
// AI answers, since the e2e stack has no OpenRouter key) with a real account, plus routed answers
// for what the real one never says. Chromium only: the app is the same in every browser.
import { expect, test, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import { idb } from "./account-flows";
import { answerGoals, answerReality, E2E_PASSWORD, uniqueEmail } from "./fixtures";
import { waitForServiceWorker } from "./room";
import { ui } from "./views";

const line = (id: string) => buddyContent.lines.find((l) => l.id === id)!.text;
const OFFLINE = line("buddy.ai-offline");
const CAPTION = ui["ai.caption"];
const next = (page: Page) => page.getByRole("button", { name: ui["onboarding.next"], exact: true });
const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const advice = (page: Page) => page.waitForResponse((r) => r.url().includes("/api/ai/advice"));
const card = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

/** Onboarding up to the Reality Check (Step 5), with the AI left on. */
async function toStep5(page: Page, { password = true }: { password?: boolean } = {}) {
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByLabel(ui["onboarding.account.email"]).fill(uniqueEmail());
  if (password) await page.getByLabel(ui["onboarding.account.password"]).fill(E2E_PASSWORD);
  for (let step = 1; step <= 4; step++) {
    await expect(heading(page, ui[`onboarding.step.${step as 1}`])).toBeVisible();
    if (step === 3) await answerGoals(page);
    await next(page).click();
  }
  await expect(heading(page, ui["onboarding.step.5"])).toBeVisible();
}

/** The chosen Split's planned Sets, straight from IndexedDB. */
const plannedSets = (page: Page) =>
  idb(
    page,
    (db) =>
      new Promise<number[]>((resolve, reject) => {
        const req = db.transaction("workouts", "readonly").objectStore("workouts").getAll();
        req.onsuccess = () =>
          resolve(req.result.flatMap((w: { exercises: { plannedSets: number }[] }) => w.exercises.map((e) => e.plannedSets)));
        req.onerror = () => reject(req.error);
      }),
  );

test.describe("Hverdagen din and Velg plan with the AI", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("Buddy's wording and the plan options come back adapted, and the chosen plan keeps the adaptations", async ({ page }) => {
    await page.goto("/");
    await toStep5(page);

    // Step 5: the line the AI picked (all "Nei": the ledig line), if it is there when NESTE is pressed.
    const reality = advice(page);
    await answerReality(page);
    await reality;
    await next(page).click();
    await expect(page.getByText(line("buddy.reality-ok-ledig"), { exact: true })).toBeVisible();
    await next(page).click();

    // Step 6: the rule-made cards first, then the AI's arrangement: caption, labels, a why line.
    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    await expect(page.getByText(CAPTION, { exact: true }).first()).toBeVisible({ timeout: 10_000 });
    const helkropp = card(page, "Helkropp A/B");
    await expect(helkropp.getByText("Færre sett", { exact: true })).toBeVisible();
    await expect(helkropp.getByText("Fokus først", { exact: true })).toBeVisible();
    await expect(helkropp.getByText(line("buddy.plan-why-focus"), { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Velg Helkropp A/B", exact: true }).click();
    await expect(page.getByRole("button", { name: ui["onboarding.plan.home"], exact: true })).toBeVisible();
    const sets = await plannedSets(page);
    expect(sets.length).toBeGreaterThan(0);
    expect(sets.every((n) => n <= 2)).toBe(true);
  });

  test("an answer with an id that is not allowed changes nothing", async ({ page }) => {
    await page.route("**/api/ai/advice", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          options: [
            { templateId: "split.invented", adaptations: ["adaptation.fewer-sets"], whyId: null },
            { templateId: "split.full-body-ab", adaptations: [], whyId: null },
          ],
          realityLineId: "buddy.invented",
        }),
      }),
    );
    await page.goto("/");
    await toStep5(page);
    const reality = advice(page);
    await answerReality(page);
    await reality;
    await next(page).click();
    await expect(page.getByText(buddyContent.lines.find((l) => l.id === "buddy.reality-ok")!.text, { exact: true })).toBeVisible();
    await next(page).click();

    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    await expect(page.getByRole("button", { name: "Velg Helkropp A/B", exact: true })).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.getByText(CAPTION, { exact: true })).toHaveCount(0);
    await expect(page.getByText("Færre sett", { exact: true })).toHaveCount(0);
  });

  for (const status of [502, 503, 401, 429]) {
    test(`an AI that answers ${status} leaves the rule-based result, and nothing is said`, async ({ page }) => {
      await page.route("**/api/ai/advice", (route) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "ai_unavailable", message: "x" } }),
        }),
      );
      await page.goto("/");
      await toStep5(page);
      const reality = advice(page);
      await answerReality(page);
      await reality;
      await next(page).click();
      await expect(page.getByText(line("buddy.reality-ok"), { exact: true })).toBeVisible();
      await next(page).click();
      await expect(page.getByRole("button", { name: "Velg Helkropp A/B", exact: true })).toBeVisible();
      await page.waitForTimeout(500);
      await expect(page.getByText(CAPTION, { exact: true })).toHaveCount(0);
      await expect(page.getByText(OFFLINE, { exact: true })).toHaveCount(0);
    });
  }

  test("the request carries goals, the four answers and the offered ids, and nothing else", async ({ page }) => {
    const bodies: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/ai/advice")) bodies.push(r.postData() ?? "");
    });
    await page.goto("/");
    await toStep5(page);
    const reality = advice(page);
    await answerReality(page);
    await reality;
    await next(page).click();
    await next(page).click();
    await expect.poll(() => bodies.length).toBeGreaterThanOrEqual(2);
    for (const raw of bodies) {
      const body = JSON.parse(raw) as Record<string, unknown>;
      expect(Object.keys(body).sort()).toEqual(["ask", "goals", "offered", "reality"]);
      expect(Object.keys(body.goals as object).sort()).toEqual(["equipment", "experience", "focus", "objective", "weeklyGoal"]);
      expect(raw).not.toMatch(/@|john|name|email/i);
    }
  });
});

test.describe("without a connection", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("Buddy says once that personal touches need a connection, and the plan works", async ({ page, context }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/onboarding$/);
    await waitForServiceWorker(page);
    await context.setOffline(true);
    await toStep5(page, { password: false });

    // The first screen that would ask the AI says it; the next does not repeat it.
    await answerReality(page);
    await next(page).click();
    await expect(page.getByText(OFFLINE, { exact: true }).first()).toBeVisible();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    await expect(page.getByRole("button", { name: "Velg Helkropp A/B", exact: true })).toBeVisible();
    await expect(page.getByText(OFFLINE, { exact: true })).toHaveCount(0);
    await expect(page.getByText(CAPTION, { exact: true })).toHaveCount(0);

    // The plan still works.
    await page.getByRole("button", { name: "Velg Helkropp A/B", exact: true }).click();
    await expect(page.getByRole("button", { name: ui["onboarding.plan.home"], exact: true })).toBeVisible();
  });
});

test.describe("with no AI to ask", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a pending account (no token) online asks nothing and says nothing", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/ai/advice")) asked.push(r.url());
    });
    // The server cannot be reached for the account, so it stays pending: an email and no token.
    await page.route("**/api/identity/register", (route) => route.abort("connectionfailed"));
    await page.goto("/");
    await toStep5(page);
    await answerReality(page);
    await next(page).click();
    await expect(page.getByText(line("buddy.reality-ok"), { exact: true })).toBeVisible();
    await next(page).click();
    await expect(page.getByRole("button", { name: "Velg Helkropp A/B", exact: true })).toBeVisible();
    await page.waitForTimeout(500);
    expect(asked).toEqual([]);
    await expect(page.getByText(OFFLINE, { exact: true })).toHaveCount(0);
    await expect(page.getByText(CAPTION, { exact: true })).toHaveCount(0);
  });
});
