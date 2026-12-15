// Story 6.3: signing in on another device, against the real backend. Plain Playwright `test`;
// every account has a unique email, every "device" is its own browser context.
import { expect, test, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import { deviceSetting, logSets, pending, serverRecords, signedUp, snapshotOf } from "./account-flows";
import { E2E_PASSWORD, finishOnboarding, uniqueEmail } from "./fixtures";
import { waitForServiceWorker } from "./room";
import { axeViolations, smallControls, ui } from "./views";

const OFFLINE_LINE = buddyContent.lines.find((l) => l.category === "signin-offline")!.text;
const email = (page: Page) => page.getByLabel(ui["onboarding.account.email"]);
const password = (page: Page) => page.getByLabel(ui["onboarding.account.password"]);
const submit = (page: Page) => page.getByRole("button", { name: ui["account.signin.submit"], exact: true });
const haveAccount = (page: Page) => page.getByRole("button", { name: ui["account.signin.have"], exact: true });

/** A new browser context at onboarding Step 1, as a phone that has never seen RepRoute. */
async function freshDevice(browser: import("@playwright/test").Browser) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  return { context, page };
}

async function openSignIn(page: Page, address: string, pass: string) {
  await haveAccount(page).click();
  await email(page).fill(address);
  await password(page).fill(pass);
}

test.describe("sign in on another device", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  // The real backend: five attempts per email, so a unique address keeps this run on its own.
  test("repeated wrong passwords: the line under the form, with focus there", async ({ browser }) => {
    const { context, page: phone } = await freshDevice(browser);
    await openSignIn(phone, uniqueEmail(), "not the password");
    const wrong = phone.getByText(ui["account.signin.wrong"], { exact: true });
    for (let attempt = 0; attempt < 5; attempt++) {
      const answered = phone.waitForResponse("**/api/identity/login");
      await submit(phone).click();
      expect((await answered).status()).toBe(401);
      await expect(wrong).toBeVisible();
    }
    const answered = phone.waitForResponse("**/api/identity/login");
    await submit(phone).click();
    const response = await answered;
    expect(response.status()).toBe(429);
    expect(Number(response.headers()["retry-after"])).toBeGreaterThan(0);
    const line = phone.getByText(ui["account.limited"], { exact: true });
    await expect(line).toBeVisible();
    await expect(line).toBeFocused();
    await expect(wrong).toHaveCount(0);
    expect(await deviceSetting(phone, "authToken")).toBeNull();
    expect(await axeViolations(phone)).toEqual([]);
    await context.close();
  });

  test("a fresh phone gets the same Buddy, Split, goals and history, and lands on Hjem", async ({ page, browser }) => {
    const address = uniqueEmail();
    await signedUp(page, address);
    await logSets(page, 2);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);

    const { context, page: phone } = await freshDevice(browser);
    await openSignIn(phone, address, E2E_PASSWORD);
    await submit(phone).click();
    await expect(phone).not.toHaveURL(/\/onboarding/, { timeout: 20_000 });
    await expect(phone.getByRole("heading", { level: 1 })).toBeAttached();

    expect(await snapshotOf(phone)).toEqual(await snapshotOf(page));
    const own = await snapshotOf(phone);
    expect(own.sets).toHaveLength(2);
    expect(own.splits.length).toBeGreaterThan(0);
    expect(own.activeSplitId).not.toBeNull();
    expect(await pending(phone)).toBe(0); // nothing of the adopted data was echoed back
    expect(String(await deviceSetting(phone, "authToken")).split(".")).toHaveLength(3);
    expect(await deviceSetting(phone, "pendingEmail")).toBe("");
    await context.close();
  });

  test("wrong credentials: the line under the password, focus there, nothing changes", async ({ page, browser }) => {
    const address = uniqueEmail();
    await signedUp(page, address);
    const { context, page: phone } = await freshDevice(browser);
    await openSignIn(phone, address, "not the password");
    await submit(phone).click();
    await expect(phone.getByText(ui["account.signin.wrong"], { exact: true })).toBeVisible();
    await expect(password(phone)).toBeFocused();
    await expect(password(phone)).toHaveAttribute("aria-invalid", "true");
    await expect(phone).toHaveURL(/\/onboarding$/);
    expect(await deviceSetting(phone, "authToken")).toBeNull();

    // An unknown email gets the very same line.
    await email(phone).fill(uniqueEmail());
    await submit(phone).click();
    await expect(phone.getByText(ui["account.signin.wrong"], { exact: true })).toBeVisible();
    expect(await axeViolations(phone)).toEqual([]);
    expect(await smallControls(phone)).toEqual([]);
    await context.close();
  });

  test("offline: Buddy says signing in needs a connection, and the app goes on", async ({ browser }) => {
    const { context, page: phone } = await freshDevice(browser);
    await context.setOffline(true);
    await haveAccount(phone).click();
    await expect(phone.getByText(OFFLINE_LINE, { exact: true })).toBeVisible();
    await email(phone).fill("john@example.no");
    await password(phone).fill(E2E_PASSWORD);
    await submit(phone).click();
    await expect(phone.getByText(OFFLINE_LINE, { exact: true })).toBeVisible();
    expect(await deviceSetting(phone, "authToken")).toBeNull();
    // Local use goes on: back to making the account and on to Step 2 offline.
    await phone.getByRole("button", { name: ui["account.signin.back"], exact: true }).click();
    await email(phone).fill("john@example.no");
    await phone.getByRole("button", { name: ui["onboarding.next"], exact: true }).click();
    await expect(phone.getByRole("heading", { level: 1, name: ui["onboarding.step.2"], exact: true })).toBeFocused();
    await context.close();
  });

  test("a profile made offline whose email is taken signs in and merges with the account", async ({ page, browser }) => {
    const address = uniqueEmail();
    await signedUp(page, address);
    await logSets(page, 2);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    const accountSnapshot = await snapshotOf(page);

    // The other phone onboards with no connection, with the same email and a plan of its own.
    const { context, page: phone } = await freshDevice(browser);
    await waitForServiceWorker(phone);
    await context.setOffline(true);
    await finishOnboarding(phone, address);
    const ownSplit = (await snapshotOf(phone)).splits;
    expect(await deviceSetting(phone, "pendingEmail")).toBe(address);

    // Online again: Buddy asks for the password; the email is taken; sign in to that account.
    await context.setOffline(false);
    await password(phone).fill("some other password");
    await phone.getByRole("button", { name: ui["account.ask.submit"], exact: true }).click();
    await expect(phone.getByText(ui["onboarding.account.taken"], { exact: true })).toBeVisible();
    await phone.getByRole("button", { name: ui["account.signin.taken"], exact: true }).click();
    await expect(email(phone)).toHaveValue(address);
    await password(phone).fill(E2E_PASSWORD);
    await submit(phone).click();
    await expect.poll(() => deviceSetting(phone, "accountEmail"), { timeout: 20_000 }).toBe(address);
    await expect.poll(() => pending(phone), { timeout: 20_000 }).toBe(0);

    // The account's Splits, Sets and events are on the phone, and the phone's own are in the account.
    const merged = await snapshotOf(phone);
    for (const key of ["splits", "sets", "events"] as const) {
      for (const id of accountSnapshot[key]) expect(merged[key]).toContain(id);
    }
    for (const id of ownSplit) expect(merged.splits).toContain(id);
    const server = await serverRecords(phone);
    expect(server.filter((r) => r.type === "GoalChange").length).toBeGreaterThanOrEqual(2);
    expect(server.filter((r) => r.type === "Set")).toHaveLength(2);
    const serverSplits = server.filter((r) => r.type === "Split").map((r) => r.id);
    for (const id of ownSplit) expect(serverSplits).toContain(id);

    // At most one open Session: the account's, newest, is the only unfinished one.
    expect(merged.events.filter((e) => e.startsWith("SessionStarted:"))).toHaveLength(1);
    await context.close();
  });
});
