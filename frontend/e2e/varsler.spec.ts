// Story 7.5: Buddy's Monday greeting, client side: the question on Hjem, the opt-in in
// UserSettings, the push subscription and the Varsler switch. The browser's Notification and
// PushManager are stubbed (a headless browser has no push service); the one real-backend test
// at the end runs the subscription through the real API with its mock sender.
import { expect, test as plain, type Page } from "@playwright/test";
import { deviceSetting, idb, pending, serverRecords, signedUp } from "./account-flows";
import { test } from "./fixtures";
import { seed, TODAY } from "./seed";
import { axeViolations, smallControls, ui } from "./views";
import buddy from "../../content/buddy.nb.json" with { type: "json" };

const line = (category: string) => buddy.lines.find((l) => l.category === category)!.text;
const ASK = line("weekly-ask");
const sw = (page: Page) => page.getByRole("switch", { name: ui["innstillinger.varsler.label"], exact: true });
const yes = (page: Page) => page.getByRole("button", { name: ui["weekly.yes"], exact: true });
const no = (page: Page) => page.getByRole("button", { name: ui["weekly.no"], exact: true });
const speech = (page: Page) => page.locator(".type-speech");

interface Stub {
  /** What `Notification.permission` says at first. */
  permission?: NotificationPermission;
  /** What the browser answers when the app asks. */
  answer?: NotificationPermission;
  /** No `PushManager` at all (an old browser, or iPhone Safari outside the Home Screen). */
  noPush?: boolean;
}

/** Replaces the browser's permission and push objects with ones the test controls. */
async function stubPush(page: Page, { permission = "default", answer = "granted", noPush = false }: Stub = {}) {
  await page.addInitScript(
    ({ permission, answer, noPush }) => {
      const w = window as unknown as { __asked: number };
      w.__asked = 0;
      if (noPush) {
        Reflect.deleteProperty(window, "PushManager");
        return;
      }
      let current = sessionStorage.getItem("e2e-permission") ?? permission;
      Object.defineProperty(Notification, "permission", { get: () => current, configurable: true });
      Notification.requestPermission = async () => {
        w.__asked++;
        // A browser never re-prompts once the User has blocked notifications.
        if (current === "denied") return "denied";
        current = answer;
        sessionStorage.setItem("e2e-permission", answer);
        return answer;
      };
      const make = (endpoint: string, key: ArrayBuffer | null) => ({
        endpoint,
        options: { applicationServerKey: key },
        toJSON: () => ({ endpoint, keys: { p256dh: "BPe2eKey", auth: "e2eAuth" } }),
        unsubscribe: async () => {
          sessionStorage.removeItem("e2e-sub");
          return true;
        },
      });
      PushManager.prototype.getSubscription = async () => {
        const stored = sessionStorage.getItem("e2e-sub");
        if (!stored) return null;
        const { endpoint, key } = JSON.parse(stored) as { endpoint: string; key: number[] };
        return make(endpoint, new Uint8Array(key).buffer) as unknown as PushSubscription;
      };
      PushManager.prototype.subscribe = async (options) => {
        const endpoint = `https://push.example.com/e2e/${Math.random().toString(36).slice(2)}`;
        const key = Array.from(new Uint8Array(options!.applicationServerKey as ArrayBuffer));
        sessionStorage.setItem("e2e-sub", JSON.stringify({ endpoint, key }));
        return make(endpoint, new Uint8Array(key).buffer) as unknown as PushSubscription;
      };
    },
    { permission, answer, noPush },
  );
}

const asked = (page: Page) => page.evaluate(() => (window as unknown as { __asked: number }).__asked);

/** Answers `/api/push/*` in the page and records what the app sent. */
async function fakePushApi(page: Page) {
  const sent = { subscribe: [] as Record<string, unknown>[], unsubscribe: [] as Record<string, unknown>[] };
  await page.route("**/api/push/config", (route) =>
    route.fulfill({ contentType: "application/json", body: JSON.stringify({ mode: "mock", publicKey: "BGb35EU7CkVpthdNMuM9U8umBhCMKdBXDs43T1MilueVESAsqPVzpZbyXx9G1qdJf6CEFTbzshjxG-Erzwejj_E" }) }),
  );
  await page.route("**/api/push/subscribe", (route) => {
    sent.subscribe.push(route.request().postDataJSON() as Record<string, unknown>);
    return route.fulfill({ status: 204 });
  });
  await page.route("**/api/push/unsubscribe", (route) => {
    sent.unsubscribe.push(route.request().postDataJSON() as Record<string, unknown>);
    return route.fulfill({ status: 204 });
  });
  return sent;
}

/** The `user-settings` row, straight from IndexedDB. */
const settings = (page: Page) =>
  idb(
    page,
    (db) =>
      new Promise<Record<string, unknown> | undefined>((resolve, reject) => {
        const req = db.transaction("userSettings", "readonly").objectStore("userSettings").get("user-settings");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );

/** Hjem after a first finished Session with Sets. */
async function hjemAfterFirstSession(page: Page) {
  await page.goto("/");
  await seed(page, 0, [TODAY]);
}

test.describe("Buddy asks about the Monday greeting (375 × 812)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("asks once after the first finished Session; Ja takk asks the browser, stores the opt-in and subscribes", async ({ page }) => {
    await stubPush(page);
    const sent = await fakePushApi(page);
    await page.goto("/");
    await expect(page.getByText(/^Neste: /)).toBeVisible();
    // No finished Session yet: no question.
    await expect(speech(page)).not.toHaveText(ASK);

    await seed(page, 0, [TODAY]);
    await expect(speech(page)).toHaveText(ASK);
    await expect(yes(page)).toBeVisible();
    await expect(no(page)).toBeVisible();
    expect(await smallControls(page)).toEqual([]);
    // The two buttons make Buddy's box taller, so the caption strip sits under the Tab bar until scrolled.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await axeViolations(page)).toEqual([]);
    expect(await asked(page)).toBe(0);

    await yes(page).click();
    await expect(speech(page)).toHaveText(line("weekly-yes"));
    expect(await asked(page)).toBe(1);
    await expect.poll(async () => (await settings(page))?.weeklyGreeting).toBe(true);
    await expect.poll(() => sent.subscribe.length).toBe(1);
    expect(sent.subscribe[0]).toMatchObject({ keys: { p256dh: "BPe2eKey", auth: "e2eAuth" } });
    expect(String(sent.subscribe[0].endpoint)).toMatch(/^https:\/\/push\.example\.com\/e2e\//);
    // The choice is a synced UserSettings write (an outbox entry), not a device setting.
    expect(await deviceSetting(page, "weeklyGreeting")).toBeNull();

    // Asked once: it never comes back, and the same subscription is not sent again.
    await page.reload();
    await expect(page.getByText(/^Neste: /)).toBeVisible();
    await expect(speech(page)).not.toHaveText(ASK);
    expect(sent.subscribe).toHaveLength(1);
    await page.goto("/buddy/innstillinger");
    await expect(sw(page)).toHaveAttribute("aria-checked", "true");
  });

  test("Nei takk stores off, subscribes nothing and never asks again; Varsler can turn it on later", async ({ page }) => {
    await stubPush(page);
    const sent = await fakePushApi(page);
    await hjemAfterFirstSession(page);
    await no(page).click();
    await expect(speech(page)).toHaveText(line("weekly-no"));
    await expect.poll(async () => (await settings(page))?.weeklyGreeting).toBe(false);
    expect(await asked(page)).toBe(0);
    expect(sent.subscribe).toHaveLength(0);

    await page.reload();
    await expect(page.getByText(/^Neste: /)).toBeVisible();
    await expect(speech(page)).not.toHaveText(ASK);

    await page.goto("/buddy/innstillinger");
    await expect(sw(page)).toHaveAttribute("aria-checked", "false");
    await sw(page).click();
    await expect(sw(page)).toHaveAttribute("aria-checked", "true");
    await expect.poll(async () => (await settings(page))?.weeklyGreeting).toBe(true);
    await expect.poll(() => sent.subscribe.length).toBe(1);
  });

  test("turning the switch off removes this device's subscription", async ({ page }) => {
    await stubPush(page);
    const sent = await fakePushApi(page);
    await hjemAfterFirstSession(page);
    await yes(page).click();
    await expect.poll(() => sent.subscribe.length).toBe(1);
    await page.goto("/buddy/innstillinger");
    await expect(sw(page)).toHaveAttribute("aria-checked", "true");
    await sw(page).click();
    await expect(sw(page)).toHaveAttribute("aria-checked", "false");
    await expect.poll(async () => (await settings(page))?.weeklyGreeting).toBe(false);
    await expect.poll(() => sent.unsubscribe.length).toBe(1);
    expect(sent.unsubscribe[0].endpoint).toBe(sent.subscribe[0].endpoint);
  });

  test("Ja takk refused by the browser stores off and Buddy says it is blocked", async ({ page }) => {
    await stubPush(page, { answer: "denied" });
    const sent = await fakePushApi(page);
    await hjemAfterFirstSession(page);
    await yes(page).click();
    await expect(speech(page)).toHaveText(line("weekly-blocked"));
    await expect.poll(async () => (await settings(page))?.weeklyGreeting).toBe(false);
    expect(sent.subscribe).toHaveLength(0);
  });

  test("a browser that already blocks notifications: no question, and Varsler is off with its sub-line", async ({ page }) => {
    await stubPush(page, { permission: "denied" });
    await hjemAfterFirstSession(page);
    await expect(speech(page)).not.toHaveText(ASK);
    await page.goto("/buddy/innstillinger");
    await expect(sw(page)).toHaveAttribute("aria-checked", "false");
    await expect(page.getByText(ui["innstillinger.varsler.denied"], { exact: true })).toBeVisible();
    await sw(page).click();
    await expect(sw(page)).toHaveAttribute("aria-checked", "false");
    expect(await settings(page)).toMatchObject({ timeZone: expect.any(String) });
    expect((await settings(page))?.weeklyGreeting).toBeUndefined();
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("without push support there is no question, and the switch says why it is off", async ({ page }) => {
    await stubPush(page, { noPush: true });
    await hjemAfterFirstSession(page);
    await expect(speech(page)).not.toHaveText(ASK);
    await page.goto("/buddy/innstillinger");
    await expect(sw(page)).toHaveAttribute("aria-checked", "false");
    await expect(page.getByText(ui["innstillinger.varsler.unsupported"], { exact: true })).toBeVisible();
  });
});

test.describe("iPhone Safari outside the Home Screen", () => {
  test.use({
    viewport: { width: 375, height: 812 },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  });

  test("Varsler is off with the Home Screen hint", async ({ page }) => {
    await stubPush(page, { noPush: true });
    await page.goto("/buddy/innstillinger");
    await expect(sw(page)).toHaveAttribute("aria-checked", "false");
    await expect(page.getByText(ui["innstillinger.varsler.ios"], { exact: true })).toBeVisible();
  });
});

plain.describe("with the real backend (mock sender, no VAPID keys)", () => {
  plain.use({ viewport: { width: 375, height: 812 } });

  plain("the opt-in syncs and the subscription reaches the server; turning off removes it", async ({ page }) => {
    await stubPush(page);
    await signedUp(page);
    await page.goto("/buddy/innstillinger");
    const subscribed = page.waitForResponse((r) => r.url().endsWith("/api/push/subscribe"));
    await sw(page).click();
    expect((await subscribed).status()).toBe(204);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    const record = (await serverRecords(page)).find((r) => r.type === "UserSettings");
    expect(record?.data.weeklyGreeting).toBe(true);
    expect(typeof record?.data.timeZone).toBe("string");

    const config = await page.request.get("/api/push/config");
    expect(await config.json()).toMatchObject({ mode: "mock" });

    const removed = page.waitForResponse((r) => r.url().endsWith("/api/push/unsubscribe"));
    await sw(page).click();
    expect((await removed).status()).toBe(204);
    await expect.poll(() => pending(page), { timeout: 15_000 }).toBe(0);
    const after = (await serverRecords(page)).find((r) => r.type === "UserSettings");
    expect(after?.data.weeklyGreeting).toBe(false);
  });
});
