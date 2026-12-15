// Story 8.4: delete my account, against the real backend (the isolated e2e stack only: this
// deletes accounts). Plain Playwright `test`; every account has a unique email.
import { expect, test, type Browser, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import { deviceSetting, idb, localSets, logSets, pending, serverRecords, signedUp, snapshotOf } from "./account-flows";
import { E2E_PASSWORD, uniqueEmail } from "./fixtures";
import { axeViolationsAtEnd, smallControls, ui } from "./views";

const line = (category: string) => buddyContent.lines.find((l) => l.category === category)!.text;
const OFFLINE_LINE = line("delete-offline");
const AGAIN_LINE = line("signin-again");

const konto = (page: Page) => page.getByRole("region", { name: ui["innstillinger.konto.title"], exact: true });
const button = (page: Page, name: string) => konto(page).getByRole("button", { name, exact: true });
const password = (page: Page) => konto(page).getByLabel(ui["onboarding.account.password"]);
const text = (page: Page, value: string) => konto(page).getByText(value, { exact: true });

/** How many records of every kind this phone holds. */
const records = (page: Page) =>
  idb(page, async (db) => {
    const stores = ["userSettings", "splits", "workouts", "sets", "events", "buddyLook", "roomColors"];
    const counts = await Promise.all(
      stores.map(
        (store) =>
          new Promise<number>((resolve, reject) => {
            const req = db.transaction(store, "readonly").objectStore(store).count();
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          }),
      ),
    );
    return counts.reduce((sum, n) => sum + n, 0);
  });

/** Konto → "Slett kontoen" → "Fortsett": the password step. */
async function toPasswordStep(page: Page) {
  await page.goto("/buddy/innstillinger");
  await button(page, ui["account.delete.open"]).click();
  await button(page, ui["account.delete.continue"]).click();
  await expect(password(page)).toBeFocused();
}

/** What the server holds for this phone's account is still all there. */
async function serverStillHolds(page: Page, sets: number) {
  expect((await serverRecords(page)).filter((r) => r.type === "Set")).toHaveLength(sets);
}

async function signedUpWithSets(page: Page, address: string, sets: number) {
  await signedUp(page, address);
  await logSets(page, sets);
  await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
}

/** A new browser context, as a second phone that signs in to the account. */
async function secondPhone(browser: Browser, address: string, sets: number) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole("button", { name: ui["account.signin.have"], exact: true }).click();
  await page.getByLabel(ui["onboarding.account.email"]).fill(address);
  await page.getByLabel(ui["onboarding.account.password"]).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: ui["account.signin.submit"], exact: true }).click();
  await expect.poll(() => deviceSetting(page, "accountEmail"), { timeout: 20_000 }).toBe(address);
  await expect.poll(() => localSets(page), { timeout: 20_000 }).toBe(sets);
  return { context, page };
}

test.describe("delete my account", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("two steps, nothing goes before the confirmation; then the phone keeps its data and another phone is told", async ({ page, browser }) => {
    const address = uniqueEmail();
    await signedUpWithSets(page, address, 2);
    const sets = await localSets(page);
    const token = (await deviceSetting(page, "authToken")) as string;
    const { context, page: other } = await secondPhone(browser, address, sets);

    // Step 1: what is deleted, with the download first. It is a separate step, in place.
    await page.goto("/buddy/innstillinger");
    await button(page, ui["account.delete.open"]).click();
    await expect(text(page, ui["account.delete.warning"])).toBeFocused();
    await expect(page).toHaveURL(/\/buddy\/innstillinger$/);
    await expect(button(page, ui["account.export.open"])).toBeVisible();
    await expect(password(page)).toHaveCount(0);
    expect(await axeViolationsAtEnd(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    // The download works from here, and nothing is deleted by it.
    const [download] = await Promise.all([page.waitForEvent("download"), button(page, ui["account.export.open"]).click()]);
    expect(download.suggestedFilename()).toMatch(/^reproute-data-\d{4}-\d{2}-\d{2}\.json$/);
    // Cancelling changes nothing, and asking again starts from step 1.
    await button(page, ui["account.delete.cancel"]).click();
    await expect(button(page, ui["account.delete.open"])).toBeVisible();
    await serverStillHolds(page, sets);
    await button(page, ui["account.delete.open"]).click();
    await button(page, ui["account.delete.continue"]).click();

    // Step 2: the password. Nothing is focused on the deleting button, and Enter never deletes.
    await expect(password(page)).toBeFocused();
    await expect(password(page)).toHaveAttribute("autocomplete", "current-password");
    await expect(button(page, ui["account.delete.yes"])).not.toBeFocused();
    expect(await axeViolationsAtEnd(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await password(page).fill(E2E_PASSWORD);
    await password(page).press("Enter");
    await expect(button(page, ui["account.delete.yes"])).toBeVisible();
    expect(await deviceSetting(page, "authToken")).toBe(token);
    await serverStillHolds(page, sets);

    // Empty and wrong passwords delete nothing.
    await password(page).fill("");
    await button(page, ui["account.delete.yes"]).click();
    await expect(text(page, ui["account.delete.password-missing"])).toBeVisible();
    await password(page).fill("not the password");
    await button(page, ui["account.delete.yes"]).click();
    await expect(text(page, ui["account.delete.wrong"])).toBeFocused();
    expect(await deviceSetting(page, "authToken")).toBe(token);
    expect(await deviceSetting(page, "authExpired")).not.toBe(true);
    await serverStillHolds(page, sets);

    // Offline: nothing is asked, Buddy says why.
    await page.context().setOffline(true);
    await password(page).fill(E2E_PASSWORD);
    await button(page, ui["account.delete.yes"]).click();
    await expect(page.getByText(OFFLINE_LINE, { exact: true })).toBeVisible();
    expect(await deviceSetting(page, "authToken")).toBe(token);
    await page.context().setOffline(false);
    await serverStillHolds(page, sets);

    // The right password: gone.
    const held = await records(page);
    await button(page, ui["account.delete.yes"]).click();
    await expect(text(page, ui["account.delete.done"])).toBeFocused();
    expect(await axeViolationsAtEnd(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    const login = await page.request.post("/api/identity/login", { data: { email: address, password: E2E_PASSWORD } });
    expect(login.status()).toBe(401);
    const old = await page.request.get("/api/sync/pull?cursor=0&limit=500", { headers: { Authorization: `Bearer ${token}` } });
    expect(old.status()).toBe(401);

    // This phone: no account, no token, all of its data, and all of it queued again.
    for (const key of ["authToken", "accountEmail", "accountId", "authExpired"]) expect(await deviceSetting(page, key)).toBeNull();
    expect(await localSets(page)).toBe(sets);
    expect(await records(page)).toBe(held);
    await expect.poll(() => pending(page)).toBe(held);
    expect(await pending(page, "Set")).toBe(sets);
    await button(page, ui["account.delete.close"]).click();
    await expect(button(page, ui["account.signin.open"])).toBeVisible();
    await expect(button(page, ui["account.delete.open"])).toHaveCount(0);
    await expect(konto(page).getByText(/@example\.no/)).toHaveCount(0);
    // Nothing is pushed anywhere without an account.
    const requests: string[] = [];
    page.on("request", (request) => request.url().includes("/api/sync/") && requests.push(request.url()));
    await page.reload();
    await page.waitForTimeout(1500);
    expect(requests).toEqual([]);

    // The other phone's next sync gets 401: the expired-login flow, nothing lost.
    const before = await snapshotOf(other);
    await other.reload();
    await expect.poll(() => deviceSetting(other, "authExpired"), { timeout: 20_000 }).toBe(true);
    await expect(other.getByRole("main").getByText(AGAIN_LINE, { exact: true })).toBeVisible();
    expect(await snapshotOf(other)).toEqual(before);
    // Signing in fails with the usual line.
    await other.getByLabel(ui["onboarding.account.password"]).fill(E2E_PASSWORD);
    await other.getByRole("button", { name: ui["account.signin.submit"], exact: true }).click();
    await expect(other.getByText(ui["account.signin.wrong"], { exact: true })).toBeVisible();
    expect(await localSets(other)).toBe(sets);
    // It can remove its data, in place.
    await other.goto("/buddy/innstillinger");
    await button(other, ui["account.logout.open"]).click();
    await button(other, ui["account.logout.remove"]).click();
    await button(other, ui["account.remove.yes"]).click();
    await expect(other).toHaveURL(/\/onboarding$/, { timeout: 15_000 });
    expect(await localSets(other)).toBe(0);
    await context.close();
  });

  test("a new account on the same phone gets the whole history back", async ({ page }) => {
    const address = uniqueEmail();
    await signedUpWithSets(page, address, 2);
    const sets = await localSets(page);
    await toPasswordStep(page);
    await password(page).fill(E2E_PASSWORD);
    await button(page, ui["account.delete.yes"]).click();
    await expect(text(page, ui["account.delete.done"])).toBeVisible();
    await expect.poll(() => pending(page, "Set")).toBe(sets);

    // The same address is free again; signing in as a new account pushes everything.
    const again = await page.request.post("/api/identity/register", { data: { email: address, password: E2E_PASSWORD } });
    expect(again.status()).toBe(201);
    await button(page, ui["account.delete.close"]).click();
    await button(page, ui["account.signin.open"]).click();
    await page.getByLabel(ui["onboarding.account.email"]).fill(address);
    await password(page).fill(E2E_PASSWORD);
    await konto(page).getByRole("button", { name: ui["account.signin.submit"], exact: true }).click();
    await expect.poll(() => deviceSetting(page, "accountEmail"), { timeout: 20_000 }).toBe(address);
    await expect.poll(() => pending(page), { timeout: 20_000 }).toBe(0);
    expect((await serverRecords(page)).filter((r) => r.type === "Set")).toHaveLength(sets);
  });

  test("a failing server, too many tries and a login that ran out delete nothing", async ({ page, context }) => {
    await signedUpWithSets(page, uniqueEmail(), 1);
    const sets = await localSets(page);
    const token = (await deviceSetting(page, "authToken")) as string;
    await toPasswordStep(page);
    const answer = (status: number, code: string) =>
      context.route("**/api/identity/account", (route) =>
        route.fulfill({
          status,
          contentType: "application/json",
          headers: status === 429 ? { "Retry-After": "60" } : {},
          body: JSON.stringify({ error: { code, message: "x" } }),
        }),
      );
    await password(page).fill(E2E_PASSWORD);

    await answer(500, "internal");
    await button(page, ui["account.delete.yes"]).click();
    await expect(text(page, ui["account.delete.failed"])).toBeFocused();
    await context.unroute("**/api/identity/account");

    await answer(429, "too_many_requests");
    await button(page, ui["account.delete.yes"]).click();
    await expect(text(page, ui["account.limited"])).toBeFocused();
    await context.unroute("**/api/identity/account");

    expect(await deviceSetting(page, "authToken")).toBe(token);
    expect(await localSets(page)).toBe(sets);
    await serverStillHolds(page, sets);

    await answer(401, "unauthorized");
    await button(page, ui["account.delete.yes"]).click();
    await expect(text(page, ui["account.delete.expired"])).toBeFocused();
    await context.unroute("**/api/identity/account");
    expect(await deviceSetting(page, "authExpired")).toBe(true);
    expect(await localSets(page)).toBe(sets);
    expect(await deviceSetting(page, "accountId")).not.toBeNull();
    await serverStillHolds(page, sets);
  });
});
