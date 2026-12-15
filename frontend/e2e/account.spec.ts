// Story 6.1: the account. Plain Playwright `test` (a fresh install meets onboarding), with the
// register call answered in the page, except the last describe, which uses the real backend.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import { deviceSetting } from "./account-flows";
import { E2E_PASSWORD, finishOnboarding, mockRegister } from "./fixtures";
import { waitForServiceWorker } from "./room";
import { axeViolations, smallControls, ui } from "./views";

const ASK = buddyContent.lines.find((l) => l.category === "account-ask")!.text;
const password = (page: Page) => page.getByLabel(ui["onboarding.account.password"]);
// Buddy's question in the Speech box (the status region also reads it out once).
const ask = (page: Page) => page.getByRole("main").getByText(ASK, { exact: true });
const email = (page: Page) => page.getByLabel(ui["onboarding.account.email"]);
const submit = (page: Page) => page.getByRole("button", { name: ui["account.ask.submit"], exact: true });
const konto = (page: Page) => page.getByRole("region", { name: ui["innstillinger.konto.title"], exact: true });

/** Onboards with no connection (a pending account), lands on Hjem, and stays offline. */
async function onboardOffline(page: Page, context: BrowserContext) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  // The service worker holds the app shell, so Hjem still loads with no connection.
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await finishOnboarding(page, "john@example.no");
  await expect(page.getByText(ui["hjem.start"], { exact: false }).first()).toBeVisible();
}

test.describe("a pending account on Hjem", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("offline there is no question; online Buddy asks, and the password makes the account", async ({ page, context }) => {
    await mockRegister(page);
    await onboardOffline(page, context);
    expect(await deviceSetting(page, "pendingEmail")).toBe("john@example.no");
    await expect(ask(page)).toHaveCount(0);

    await context.setOffline(false);
    await expect(ask(page)).toBeVisible();
    await expect(password(page)).toHaveAttribute("autocomplete", "new-password");
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);

    await password(page).fill(E2E_PASSWORD);
    await submit(page).click();
    await expect(ask(page)).toHaveCount(0);
    await expect.poll(() => deviceSetting(page, "authToken")).toBe("e2e.fake.token");
    expect(await deviceSetting(page, "pendingEmail")).toBe("");
    expect(await deviceSetting(page, "accountEmail")).toBe("john@example.no");
    await expect(page.getByText(ui["onboarding.account.created"], { exact: true }).first()).toBeAttached();
  });

  test("a short password is flagged and nothing is sent", async ({ page, context }) => {
    let requests = 0;
    await page.route("**/api/identity/register", (route) => {
      requests++;
      return route.abort();
    });
    await onboardOffline(page, context);
    await context.setOffline(false);
    await expect(ask(page)).toBeVisible();
    await submit(page).click();
    await expect(password(page)).toBeFocused();
    await expect(page.getByText(ui["onboarding.account.password.missing"], { exact: true })).toBeVisible();
    await password(page).fill("short");
    await submit(page).click();
    await expect(page.getByText(ui["onboarding.account.password.short"], { exact: true })).toBeVisible();
    expect(requests).toBe(0);
  });

  test("too many attempts: the line under the form, and the account stays pending", async ({ page, context }) => {
    await page.route("**/api/identity/register", (route) =>
      route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "too_many_requests", message: "x" } }),
      }),
    );
    await onboardOffline(page, context);
    await context.setOffline(false);
    await expect(ask(page)).toBeVisible();
    await password(page).fill(E2E_PASSWORD);
    await submit(page).click();
    const line = page.getByText(ui["account.limited"], { exact: true });
    await expect(line).toBeVisible();
    await expect(line).toBeFocused();
    expect(await deviceSetting(page, "pendingEmail")).toBe("john@example.no");
    expect(await deviceSetting(page, "authToken")).toBeNull();
  });

  test("an email in use: the email can be changed in place and the account is made", async ({ page, context }) => {
    await page.route("**/api/identity/register", async (route) => {
      const { email: address } = route.request().postDataJSON() as { email: string };
      if (address === "john@example.no") {
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "email_taken", message: "in use" } }),
        });
      }
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ token: "e2e.fake.token", user: { id: "u", email: address } }),
      });
    });
    await onboardOffline(page, context);
    await context.setOffline(false);
    await password(page).fill(E2E_PASSWORD);
    await submit(page).click();
    await expect(page.getByText(ui["onboarding.account.taken"], { exact: true })).toBeVisible();
    await expect(email(page)).toBeFocused();
    expect(await deviceSetting(page, "pendingEmail")).toBe("john@example.no");
    await page.getByRole("button", { name: ui["onboarding.account.other-email"], exact: true }).click();
    await expect(email(page)).toHaveValue("");
    await email(page).fill("anna@example.no");
    await submit(page).click();
    await expect.poll(() => deviceSetting(page, "accountEmail")).toBe("anna@example.no");
    await expect(ask(page)).toHaveCount(0);
  });

  test("when the server cannot be reached the question stays and nothing is lost", async ({ page, context }) => {
    await page.route("**/api/identity/register", (route) => route.abort("connectionfailed"));
    await onboardOffline(page, context);
    await context.setOffline(false);
    await password(page).fill(E2E_PASSWORD);
    await submit(page).click();
    await expect(ask(page)).toBeVisible();
    await expect(page.getByText(ui["account.ask.unavailable"], { exact: true })).toBeVisible();
    expect(await deviceSetting(page, "pendingEmail")).toBe("john@example.no");
    expect(await deviceSetting(page, "authToken")).toBeNull();
  });
});

test.describe("Innstillinger → Konto", () => {
  test("a pending account says it is made when the connection is back", async ({ page, context }) => {
    await mockRegister(page);
    await onboardOffline(page, context);
    await context.setOffline(false);
    await page.goto("/buddy/innstillinger");
    await expect(konto(page).getByText(ui["innstillinger.konto.pending"], { exact: true })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });

  test("an account shows its email", async ({ page }) => {
    await mockRegister(page);
    await page.goto("/");
    await expect(page).toHaveURL(/\/onboarding$/);
    await finishOnboarding(page, "john@example.no");
    await page.goto("/buddy/innstillinger");
    await expect(konto(page).getByText(ui["innstillinger.konto.email"].replace("{email}", "john@example.no"), { exact: true })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
  });
});

// The real backend behind the proxy: nothing is faked here.
test.describe("the real account service", () => {
  test("registers, keeps the token and refuses the same email in another letter case", async ({ page, browser }) => {
    const address = `john+${Date.now()}@example.no`;
    await page.goto("/");
    await expect(page).toHaveURL(/\/onboarding$/);
    await email(page).fill(address);
    await password(page).fill(E2E_PASSWORD);
    await page.getByRole("button", { name: ui["onboarding.next"], exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: ui["onboarding.step.2"], exact: true })).toBeFocused();
    await expect.poll(() => deviceSetting(page, "accountEmail")).toBe(address);
    expect(String(await deviceSetting(page, "authToken")).split(".")).toHaveLength(3);

    const other = await browser.newContext();
    const second = await other.newPage();
    await second.goto("/");
    await expect(second).toHaveURL(/\/onboarding$/);
    await email(second).fill(address.toUpperCase());
    await password(second).fill("another password");
    await second.getByRole("button", { name: ui["onboarding.next"], exact: true }).click();
    await expect(second.getByText(ui["onboarding.account.taken"], { exact: true })).toBeVisible();
    expect(await deviceSetting(second, "authToken")).toBeNull();
    await other.close();
  });
});
