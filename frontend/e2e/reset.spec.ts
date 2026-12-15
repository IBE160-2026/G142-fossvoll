// Story 8.2: forgot my password, against the real backend with its mock mail (no `RESEND_API_KEY`
// on this stack). Plain Playwright `test`; every account has a unique email.
import { expect, test, type Browser, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import { deviceSetting, localSets, logSets, pending, signedUp, snapshotOf } from "./account-flows";
import { E2E_PASSWORD, uniqueEmail } from "./fixtures";
import { axeViolations, smallControls, ui } from "./views";

const NEW_PASSWORD = "a brand new passphrase";
const line = (category: string) => buddyContent.lines.find((l) => l.category === category)!.text;
const OFFLINE_LINE = line("signin-offline");
const AGAIN_LINE = line("signin-again");

const email = (page: Page) => page.getByLabel(ui["onboarding.account.email"]);
const password = (page: Page) => page.getByLabel(ui["onboarding.account.password"]);
const newPassword = (page: Page) => page.getByLabel(ui["account.reset.password"], { exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const text = (page: Page, value: string) => page.getByText(value, { exact: true });

/** A new browser context, as a phone that has never seen RepRoute. */
async function freshPhone(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  return { context, page: await context.newPage() };
}

/** Onboarding Step 1 → "Logg inn" on a fresh phone, with the email typed. */
async function openSignIn(page: Page, address: string) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await button(page, ui["account.signin.have"]).click();
  await email(page).fill(address);
}

/** The path and query of the link in the mail the mock holds for this address. */
async function mailedLink(page: Page, address: string): Promise<string> {
  let body = "";
  // The mail is written after the answer has been sent, so it may take a moment.
  await expect
    .poll(async () => {
      const response = await page.request.post("/api/identity/dev/mail", { data: { email: address } });
      if (response.ok()) body = ((await response.json()) as { text: string }).text;
      return response.status();
    })
    .toBe(200);
  const link = new URL(/https?:\/\/\S+/.exec(body)![0]);
  // The host is `APP_BASE_URL`; this stack may be served on another port, so only the rest is used.
  expect(link.pathname).toBe("/glemt-passord");
  return link.pathname + link.search;
}

test.describe("forgot my password", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("ask, open the link, set a password, sign in with it", async ({ page, browser }) => {
    const address = uniqueEmail();
    await signedUp(page, address);
    await logSets(page, 2);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    const before = await snapshotOf(page);

    // Ask from the sign-in form; the email is already filled in.
    const { context, page: phone } = await freshPhone(browser);
    await openSignIn(phone, address);
    await button(phone, ui["account.forgot.open"]).click();
    await expect(email(phone)).toHaveValue(address);
    await expect(email(phone)).toBeFocused();
    await button(phone, ui["account.forgot.submit"]).click();
    await expect(text(phone, ui["account.forgot.sent"])).toBeFocused();
    expect(await axeViolations(phone)).toEqual([]);
    expect(await smallControls(phone)).toEqual([]);
    await button(phone, ui["account.forgot.back"]).click();
    await expect(button(phone, ui["account.forgot.open"])).toBeFocused();

    // Open the link from the mail.
    const link = await mailedLink(phone, address);
    await phone.goto(link);
    await expect(phone.getByRole("heading", { level: 1, name: ui["screen.reset.title"], exact: true })).toBeVisible();
    await expect(phone).toHaveTitle(`${ui["screen.reset.title"]} – ${ui["app.name"]}`);
    await expect(phone.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
    await expect(newPassword(phone)).toHaveAttribute("autocomplete", "new-password");

    // Too short: the field says so, and the link is still good.
    await newPassword(phone).fill("short");
    await button(phone, ui["account.reset.submit"]).click();
    await expect(text(phone, ui["onboarding.account.password.short"])).toBeVisible();
    await expect(newPassword(phone)).toBeFocused();
    expect(await axeViolations(phone)).toEqual([]);
    expect(await smallControls(phone)).toEqual([]);

    await newPassword(phone).fill(NEW_PASSWORD);
    await button(phone, ui["account.reset.submit"]).click();
    await expect(text(phone, ui["account.reset.done"])).toBeFocused();
    await expect(phone).toHaveURL(/\/glemt-passord$/);
    expect(await axeViolations(phone)).toEqual([]);
    expect(await smallControls(phone)).toEqual([]);

    // The link to sign in, then the new password.
    await phone.getByRole("link", { name: ui["account.reset.signin"], exact: true }).click();
    await expect(phone.getByRole("heading", { level: 1, name: ui["screen.signin.title"], exact: true })).toBeFocused();
    await email(phone).fill(address);
    await password(phone).fill(E2E_PASSWORD);
    await button(phone, ui["account.signin.submit"]).click();
    await expect(text(phone, ui["account.signin.wrong"])).toBeVisible();
    await password(phone).fill(NEW_PASSWORD);
    await button(phone, ui["account.signin.submit"]).click();
    await expect(phone).toHaveURL(/\/$/, { timeout: 20_000 });
    await expect.poll(() => deviceSetting(phone, "accountEmail"), { timeout: 20_000 }).toBe(address);
    await expect.poll(async () => (await snapshotOf(phone)).sets, { timeout: 20_000 }).toEqual(before.sets);

    // The first phone's login was made before the reset: it asks again and keeps its data.
    await page.goto("/");
    await expect.poll(() => deviceSetting(page, "authExpired"), { timeout: 20_000 }).toBe(true);
    await expect(page.getByRole("main").getByText(AGAIN_LINE, { exact: true })).toBeVisible();
    expect(await localSets(page)).toBe(2);
    // "Glemt passord?" is there too, with the account's email locked.
    await button(page, ui["account.forgot.open"]).click();
    await expect(email(page)).toHaveValue(address);
    await expect(email(page)).toHaveAttribute("readonly", "");
    await context.close();

    // The used link says so as soon as it is opened, and offers a new one.
    const other = await freshPhone(browser);
    await other.page.goto(link);
    await expect(text(other.page, ui["account.reset.dead"])).toBeVisible();
    await expect(newPassword(other.page)).toHaveCount(0);
    expect(await axeViolations(other.page)).toEqual([]);
    await button(other.page, ui["account.reset.again"]).click();
    await email(other.page).fill(address);
    await button(other.page, ui["account.forgot.submit"]).click();
    await expect(text(other.page, ui["account.forgot.sent"])).toBeVisible();
    await expect.poll(async () => mailedLink(other.page, address)).not.toBe(link);
    await other.context.close();
  });

  test("an unknown token or none: the link is dead", async ({ page }) => {
    for (const path of ["/glemt-passord?token=nonsense", "/glemt-passord"]) {
      await page.goto(path);
      await expect(text(page, ui["account.reset.dead"])).toBeVisible();
      await expect(button(page, ui["account.reset.again"])).toBeVisible();
      await expect(newPassword(page)).toHaveCount(0);
    }
  });

  test("an unknown email gets the same line, and too many asks the limit", async ({ page }) => {
    const address = uniqueEmail();
    await openSignIn(page, address);
    await button(page, ui["account.forgot.open"]).click();
    for (let ask = 0; ask < 3; ask++) {
      const answered = page.waitForResponse("**/api/identity/forgot");
      await button(page, ui["account.forgot.submit"]).click();
      expect((await answered).status()).toBe(202);
      await expect(text(page, ui["account.forgot.sent"])).toBeVisible();
    }
    await button(page, ui["account.forgot.submit"]).click();
    await expect(text(page, ui["account.limited"])).toBeFocused();
    await expect(text(page, ui["account.forgot.sent"])).toHaveCount(0);
    const mail = await page.request.post("/api/identity/dev/mail", { data: { email: address } });
    expect(mail.status()).toBe(404);
  });

  test("offline: Buddy says this needs a connection, and nothing is sent", async ({ page, context }) => {
    await openSignIn(page, "john@example.no");
    await context.setOffline(true);
    const asked: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/identity/")) asked.push(request.url());
    });
    await button(page, ui["account.forgot.open"]).click();
    await expect(text(page, OFFLINE_LINE)).toBeVisible();
    await button(page, ui["account.forgot.submit"]).click();
    await expect(text(page, OFFLINE_LINE)).toBeVisible();
    await expect(text(page, ui["account.forgot.sent"])).toHaveCount(0);
    expect(asked).toEqual([]);
  });
});
