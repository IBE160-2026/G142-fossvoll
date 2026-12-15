// Story 6.4: a login that runs out, logging out, and removing the data. Real backend; plain
// Playwright `test` with a real account per test (a unique email).
import { expect, test, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import {
  deviceSetting,
  localSets,
  logSets,
  pending,
  serverRecords,
  setDeviceSettingRaw,
  signedUp,
  snapshotOf,
} from "./account-flows";
import { E2E_PASSWORD, uniqueEmail } from "./fixtures";
import { axeViolations, axeViolationsAtEnd, smallControls, ui } from "./views";

const AGAIN = buddyContent.lines.find((l) => l.category === "signin-again")!.text;
const again = (page: Page) => page.getByRole("main").getByText(AGAIN, { exact: true });
const email = (page: Page) => page.getByLabel(ui["onboarding.account.email"]);
const password = (page: Page) => page.getByLabel(ui["onboarding.account.password"]);
const signInSubmit = (page: Page) => page.getByRole("button", { name: ui["account.signin.submit"], exact: true });
const konto = (page: Page) => page.getByRole("region", { name: ui["innstillinger.konto.title"], exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
/** A JWT that looks right but ran out an hour ago (the signature is never checked by the app). */
const expiredToken = (sub: string) =>
  `${base64url({ alg: "HS256", typ: "JWT" })}.${base64url({ sub, exp: Math.floor(Date.now() / 1000) - 3600 })}.x`;

/** Sync requests the page makes from now on. */
function watchSync(page: Page) {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/sync/")) urls.push(request.url());
  });
  return urls;
}

test.describe("a login that runs out", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a rejected login pauses sync but not the app; signing in again resumes with nothing lost", async ({ page }) => {
    await signedUp(page, uniqueEmail());
    const token = (await deviceSetting(page, "authToken")) as string;

    // The server turns the token down (a wrong signature), and the app is opened.
    await setDeviceSettingRaw(page, "authToken", `${token}tampered`);
    await page.reload();
    await expect.poll(() => deviceSetting(page, "authExpired"), { timeout: 15_000 }).toBe(true);

    // Buddy asks on Hjem; the email is the account's and cannot be changed.
    await expect(again(page)).toBeVisible();
    await expect(email(page)).toHaveValue(/@example\.no$/);
    await expect(email(page)).toHaveAttribute("readonly", "");
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);

    // Everything still works: a Session and two Sets are logged, and wait in the outbox.
    const requests = watchSync(page);
    await logSets(page, 2);
    expect(await localSets(page)).toBe(2);
    expect(await pending(page, "Set")).toBe(2);
    expect(requests).toEqual([]);
    expect((await serverRecords(page).catch(() => [])).filter((r) => r.type === "Set")).toHaveLength(0);

    // Sign in again from Hjem: the pull resumes from the stored cursor and the outbox is pushed.
    const stored = Number(await deviceSetting(page, "syncCursor"));
    expect(stored).toBeGreaterThan(0);
    await page.goto("/");
    await expect(again(page)).toBeVisible();
    const pulls = watchSync(page);
    await password(page).fill(E2E_PASSWORD);
    await signInSubmit(page).click();
    await expect(again(page)).toHaveCount(0);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    expect(await deviceSetting(page, "authExpired")).toBe(false);
    // The pull follows the push: wait for it instead of reading the list the moment the outbox is empty.
    await expect.poll(() => pulls.find((u) => u.includes("/api/sync/pull")), { timeout: 15_000 }).toBeDefined();
    const firstPull = pulls.find((u) => u.includes("/api/sync/pull"));
    expect(firstPull).toContain(`cursor=${stored}`);
    expect((await serverRecords(page)).filter((r) => r.type === "Set")).toHaveLength(2);
  });

  test("a token past its date is caught on the phone: no request, the flag, Buddy asks", async ({ page }) => {
    await signedUp(page, uniqueEmail());
    const id = (await deviceSetting(page, "accountId")) as string;
    const expired = expiredToken(id);
    await setDeviceSettingRaw(page, "authToken", expired);
    // A run that began before the token was swapped may still send its last request with the old,
    // valid token: what must never be sent is a request carrying the token that has run out.
    const sentWithExpired: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/sync/") && request.headers().authorization === `Bearer ${expired}`) {
        sentWithExpired.push(request.url());
      }
    });
    await page.reload();
    await expect.poll(() => deviceSetting(page, "authExpired")).toBe(true);
    await expect(again(page)).toBeVisible();
    expect(sentWithExpired).toEqual([]);
  });

  test("\"Ikke nå\" is remembered; Konto still offers to sign in again", async ({ page }) => {
    await signedUp(page, uniqueEmail());
    await setDeviceSettingRaw(page, "authToken", expiredToken((await deviceSetting(page, "accountId")) as string));
    await page.reload();
    await expect(again(page)).toBeVisible();
    await button(page, ui["account.signin.later"]).click();
    await expect(again(page)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("button", { name: ui["hjem.start"] })).toBeVisible();
    await expect(again(page)).toHaveCount(0);

    await page.goto("/buddy/innstillinger");
    await expect(konto(page).getByText(ui["innstillinger.konto.expired"], { exact: true })).toBeVisible();
    await button(page, ui["account.signin.again"]).click();
    await expect(email(page)).toHaveAttribute("readonly", "");
    await password(page).fill(E2E_PASSWORD);
    await signInSubmit(page).click();
    await expect(konto(page).getByText(/^Synket kl\. \d{2}:\d{2}$/)).toBeVisible({ timeout: 15_000 });
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("logging out", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("keeps the data and the phone works; the same account can sign in again", async ({ page }) => {
    await signedUp(page, uniqueEmail());
    await logSets(page, 2);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    const before = await snapshotOf(page);

    await page.goto("/buddy/innstillinger");
    await button(page, ui["account.logout.open"]).click();
    await expect(page.getByText(ui["account.logout.choose"], { exact: true })).toBeVisible();
    expect(await axeViolationsAtEnd(page)).toEqual([]);
    await button(page, ui["account.logout.keep"]).click();

    await expect(konto(page).getByText(ui["innstillinger.konto.signed-out"], { exact: true })).toBeVisible();
    expect(await deviceSetting(page, "authToken")).toBeNull();
    expect(await snapshotOf(page)).toEqual(before);
    await expect(page.getByRole("status")).toHaveText(ui["account.signout.done"]);

    // Logging while signed out: it works and waits in the outbox.
    const requests = watchSync(page);
    await logSets(page, 1, { resume: true });
    expect(await pending(page, "Set")).toBe(1);
    expect(requests).toEqual([]);

    // The same account signs in again: the email is fixed, and everything is pushed.
    await page.goto("/buddy/innstillinger");
    await button(page, ui["account.signin.open"]).click();
    await expect(email(page)).toHaveAttribute("readonly", "");
    await password(page).fill(E2E_PASSWORD);
    await signInSubmit(page).click();
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    expect((await serverRecords(page)).filter((r) => r.type === "Set")).toHaveLength(3);
  });

  test("removing the data is a separate, confirmed step: everything but the device id goes", async ({ page }) => {
    await signedUp(page, uniqueEmail());
    const deviceId = await deviceSetting(page, "deviceId");
    await logSets(page, 2);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);

    await page.goto("/buddy/innstillinger");
    await button(page, ui["account.logout.open"]).click();
    await button(page, ui["account.logout.remove"]).click();
    await expect(page.getByText(ui["account.remove.confirm"], { exact: true })).toBeVisible();
    // Nothing is gone before the confirmation.
    expect(await localSets(page)).toBe(2);
    await button(page, ui["account.logout.cancel"]).click();
    expect(await localSets(page)).toBe(2);

    await button(page, ui["account.logout.open"]).click();
    await button(page, ui["account.logout.remove"]).click();
    await button(page, ui["account.remove.yes"]).click();
    await expect(page).toHaveURL(/\/onboarding$/, { timeout: 15_000 });
    expect(await localSets(page)).toBe(0);
    expect(await deviceSetting(page, "deviceId")).toBe(deviceId);
    expect(await deviceSetting(page, "authToken")).toBeNull();
    expect(await deviceSetting(page, "accountId")).toBeNull();
    expect((await snapshotOf(page)).splits).toEqual([]);
  });

  test("removing from a logged-out phone, and the warning about changes not synced", async ({ page }) => {
    await signedUp(page, uniqueEmail());
    await logSets(page, 2);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    // Changes that never reached the server: the token is refused, so they wait.
    await setDeviceSettingRaw(page, "authToken", expiredToken((await deviceSetting(page, "accountId")) as string));
    await page.reload();
    await expect.poll(() => deviceSetting(page, "authExpired")).toBe(true);
    await logSets(page, 1, { resume: true });
    expect(await pending(page)).toBeGreaterThan(0);

    await page.goto("/buddy/innstillinger");
    await button(page, ui["account.logout.open"]).click();
    await button(page, ui["account.logout.remove"]).click();
    await expect(page.getByText(/\d+ endringer er ikke synket og går tapt\./)).toBeVisible();
    await button(page, ui["account.logout.cancel"]).click();

    // Log out first (keeping the data), then remove from the signed-out phone: the warning stays.
    await button(page, ui["account.logout.open"]).click();
    await button(page, ui["account.logout.keep"]).click();
    await button(page, ui["account.remove.open"]).click();
    await expect(page.getByText(/\d+ endringer er ikke synket og går tapt\./)).toBeVisible();
    await button(page, ui["account.remove.yes"]).click();
    await expect(page).toHaveURL(/\/onboarding$/, { timeout: 15_000 });
  });
});
