// The `test` every spec but `onboarding.spec.ts` uses. A fresh install now starts in
// onboarding (Story 2.1), so `page.goto` of an app route clicks through it (Step 6 picks the plan "Helkropp A/B"), then the spec starts
// from Hjem as before. A device that is already onboarded is left alone.
import { expect, test as base, type Page } from "@playwright/test";
import ui from "../../content/ui.nb.json" with { type: "json" };

/** Whether this device has finished onboarding (read straight from IndexedDB). */
const onboarded = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<boolean>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const names = Array.from(idb.objectStoreNames);
          if (!names.includes("deviceSettings") || !names.includes("userSettings")) {
            idb.close();
            resolve(false);
            return;
          }
          const tx = idb.transaction(["deviceSettings", "userSettings"], "readonly");
          const flag = tx.objectStore("deviceSettings").get("onboardingCompleted");
          const settings = tx.objectStore("userSettings").get("user-settings");
          tx.oncomplete = () => {
            idb.close();
            resolve(flag.result?.value === true || Boolean(settings.result?.activeSplitId));
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

/** The password every e2e account uses (the fake register never keeps it; the real one hashes it). */
export const E2E_PASSWORD = "correct horse battery";

/**
 * Answers `POST /api/identity/register` in the page, so specs that only pass through Step 1 make
 * no real accounts (the e2e stack's database is shared by every test). `account.spec.ts` also
 * runs against the real backend.
 */
export async function mockRegister(page: Page) {
  await mockSync(page);
  await page.route("**/api/identity/register", async (route) => {
    const { email } = route.request().postDataJSON() as { email: string };
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ token: "e2e.fake.token", user: { id: "e2e-user", email: email.trim().toLowerCase() } }),
    });
  });
}

/** A fresh address per call, so a run that reaches the real backend never meets `email_taken`. */
export const uniqueEmail = () => `john+${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@example.no`;

/**
 * With the fake token the real server would answer every sync call with 401, which now means
 * "the login ran out" and would flag the account and put Buddy's question on Hjem. Failing the
 * call in the page instead makes the engine treat it as offline: quiet, nothing flagged.
 */
export async function mockSync(page: Page) {
  await page.route("**/api/sync/**", (route) => route.abort("connectionfailed"));
  await blockAi(page);
}

/**
 * Keeps the AI out of a spec that is not about it: the real mock AI would reorder and adapt the
 * plan (a different Workout order than the specs know). The app treats a failed call as no AI.
 */
export async function blockAi(page: Page) {
  await page.route("**/api/ai/advice", (route) => route.abort("connectionfailed"));
}

/** Fills Step 1: the email, and the password when the app is online and asks for one. */
export async function fillAccount(page: Page, address = "john@example.no") {
  await page.getByLabel(ui["onboarding.account.email"]).fill(address);
  const password = page.getByLabel(ui["onboarding.account.password"]);
  if (await password.count()) await password.fill(E2E_PASSWORD);
}

/** Answers Step 3 the way a User does: Helt ny, Bygge muskler, Bein + Rygg, 3 økter i uka. */
export async function answerGoals(page: Page) {
  await page.getByRole("radio", { name: ui["onboarding.goals.experience.helt-ny"], exact: true }).click();
  await page.getByRole("radio", { name: ui["onboarding.goals.objective.bygge-muskler"], exact: true }).click();
  for (const id of ["bein", "rygg"] as const) {
    await page.getByRole("button", { name: ui[`onboarding.goals.focus.${id}`], exact: true }).click();
  }
  const more = page.getByRole("button", { name: ui["onboarding.goals.weekly.increase"], exact: true });
  for (let n = 0; n < 3; n++) await more.click();
}

/** Answers Step 5 the way a User does: "Nei" to every question (the radios appear one by one). */
export async function answerReality(page: Page, yes: readonly string[] = []) {
  for (const id of ["jobb", "travle-helger", "barn", "skole"]) {
    const answer = yes.includes(id) ? ui["onboarding.reality.yes"] : ui["onboarding.reality.no"];
    await page.getByRole("group", { name: ui[`onboarding.reality.legend.${id}` as "onboarding.reality.legend.jobb"] }).getByRole("radio", { name: answer, exact: true }).click();
  }
}

/** Step 6 the way the specs need it: Velg "Helkropp A/B" (the plan the other specs know), then "Til Hjem". */
export async function pickHelkroppAndGoHome(page: Page) {
  await page.getByRole("button", { name: "Velg Helkropp A/B", exact: true }).click();
  await page.getByRole("button", { name: ui["onboarding.plan.home"], exact: true }).click();
}

/**
 * Walks onboarding the way a User does as far as Step 6 (the plan options): an email (and a
 * password when online), then NESTE through Steps 1–5 with goals and "Nei" to every Reality
 * question. Stops on Step 6. The AI is blocked unless `ai` is set.
 */
export async function reachPlanStep(page: Page, address = uniqueEmail(), { ai = false }: { ai?: boolean } = {}) {
  if (!ai) await blockAi(page);
  await expect(page).toHaveURL(/\/onboarding$/);
  await fillAccount(page, address);
  for (let step = 1; step <= 5; step++) {
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: ui[`onboarding.step.${step as 1}`],
      }),
    ).toBeVisible();
    if (step === 3) await answerGoals(page);
    if (step === 5) {
      // Answer all "Nei" (no conflict), NESTE shows the result, and the loop's NESTE moves on.
      await answerReality(page);
      await page.getByRole("button", { name: ui["onboarding.next"], exact: true }).click();
    }
    await page.getByRole("button", { name: ui["onboarding.next"], exact: true }).click();
  }
  await expect(page.getByRole("heading", { level: 1, name: ui["onboarding.step.6"] })).toBeVisible();
}

/** Leaves onboarding the way a User does: an email, then NESTE through every step. */
export async function finishOnboarding(page: Page, address = uniqueEmail()) {
  await reachPlanStep(page, address);
  await pickHelkroppAndGoHome(page);
  await expect(page).not.toHaveURL(/\/onboarding$/);
}

export const test = base.extend({
  page: async ({ page, browserName }, run) => {
    await mockRegister(page);
    // iPhone Safari invites a visitor to add the app to the Home Screen, in place of Buddy's greeting
    // (offline.spec.ts tests that invite itself). The other specs run as the installed app, so
    // WebKit says it is standalone, as Chromium never shows the invite.
    if (browserName === "webkit") {
      await page.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      });
    }
    // Buddy asks about the Monday greeting after the first finished Session (Story 7.5). Headless
    // browsers differ on `Notification.permission`; the other specs run with notifications blocked,
    // so that question stays out of their Hjem (varsler.spec.ts tests it with its own stub).
    await page.addInitScript(() => {
      if ("Notification" in window) Object.defineProperty(Notification, "permission", { get: () => "denied", configurable: true });
    });
    const rawGoto = page.goto.bind(page);
    // A fresh install redirects to /onboarding while `goto("/")` is still loading: Chromium follows
    // the redirect, WebKit reports "interrupted by another navigation". The page is where it should be.
    const goto: typeof rawGoto = async (url, options) => {
      try {
        return await rawGoto(url, options);
      } catch (error) {
        if (!/interrupted by another navigation/.test(String(error))) throw error;
        await page.waitForLoadState("load");
        return null;
      }
    };
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      await expect(page.locator("html")).toHaveAttribute("data-app-started", "true");
      if (await onboarded(page)) return response;
      // A fresh install: onboard through Hjem, then load the requested page as a first load.
      await goto("/");
      await finishOnboarding(page);
      const loaded = await goto(url, options);
      // As on the first load: wait for the app to start, or an early key press has nothing to focus.
      await expect(page.locator("html")).toHaveAttribute("data-app-started", "true");
      return loaded;
    };
    await run(page);
  },
});

export { expect };
