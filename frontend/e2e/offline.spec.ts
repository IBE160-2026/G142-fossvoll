import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import buddy from "../../content/buddy.nb.json" with { type: "json" };
import { VIEWS, axeViolations, smallControls, ui } from "./views";

// A fresh install is in its first Week, so Buddy's Speech box shows the first-week line.
const greetingLine = buddy.lines.find((l) => l.category === "first-week")!;
const GREETING = "textNoName" in greetingLine && greetingLine.textNoName ? greetingLine.textNoName : greetingLine.text;

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

/** Waits until the service worker has installed (precache done) and controls the page. */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
  });
}

/** Records every non-empty status message and every Toast that mounts. */
async function recordAnnouncements(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { statuses: string[]; toasts: string[] };
    w.statuses = [];
    w.toasts = [];
    const status = document.querySelector('[role="status"]')!;
    new MutationObserver(() => {
      const text = status.textContent ?? "";
      if (text) w.statuses.push(text);
    }).observe(status, { childList: true, characterData: true, subtree: true });
    new MutationObserver((records) => {
      for (const r of records)
        for (const node of r.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          const toast = node.matches(".toast") ? node : node.querySelector(".toast");
          if (toast) w.toasts.push(toast.textContent ?? "");
        }
    }).observe(document.body, { childList: true, subtree: true });
  });
}

const announcements = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { statuses: string[]; toasts: string[] };
    return { statuses: w.statuses, toasts: w.toasts };
  });

const indicator = (page: Page) => page.getByRole("button", { name: ui["offline.indicator"] });

/** Waits until app start has opened the local store and ensured `user-settings`. */
async function waitForAppStart(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-app-started", "true");
}

/** Reads one device-local setting straight from IndexedDB (null when absent). */
const readDeviceSetting = (page: Page, key: string) =>
  page.evaluate(
    (k) =>
      new Promise<unknown>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          if (!idb.objectStoreNames.contains("deviceSettings")) {
            idb.close();
            resolve(null);
            return;
          }
          const get = idb.transaction("deviceSettings").objectStore("deviceSettings").get(k);
          get.onsuccess = () => {
            idb.close();
            resolve(get.result?.value ?? null);
          };
        };
      }),
    key,
  );

test.describe("offline cold load", () => {
  test("after one online visit, Hjem and Plan reload offline from the precache with fonts", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await waitForServiceWorker(page);

    // Every JS/CSS file the page loaded is in the precache, not just the HTTP cache.
    const statics = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((e) => new URL(e.name).pathname)
        .filter((p) => p.startsWith("/_next/static/") && /\.(js|css)$/.test(p)),
    );
    expect(statics.length).toBeGreaterThan(0);
    const precached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        if (!name.includes("precache")) continue;
        for (const request of await (await caches.open(name)).keys()) urls.push(new URL(request.url).pathname);
      }
      return urls;
    });
    for (const path of statics) expect(precached, path).toContain(path);

    await context.setOffline(true);

    for (const view of VIEWS.filter((v) => v.path === "/" || v.path === "/plan")) {
      const response = view.path === "/" ? await page.reload() : await page.goto(view.path);
      expect(response?.fromServiceWorker()).toBe(true);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(view.title);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const fonts = await page.evaluate(async () => {
        const loaded = await document.fonts.load('20px "Pixelify Sans"', "RepRoute æøå");
        return loaded.map((f) => f.status);
      });
      expect(fonts).toContain("loaded");
      // Cold start offline: the indicator shows, with no Toast (nothing changed).
      await expect(indicator(page)).toBeVisible();
      await expect(page.locator(".toast")).toHaveCount(0);
    }

    // Tab switching offline through the Tab bar (client router).
    await page.goto("/");
    await expect(page).toHaveTitle(VIEWS[0].title);
    await page
      .getByRole("navigation", { name: ui["tab.nav.label"] })
      .getByRole("link", { name: ui["tab.plan"] })
      .click();
    await expect(page).toHaveURL(/\/plan$/);
    await expect(page).toHaveTitle(VIEWS[1].title);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.plan.title"] })).toBeVisible();
  });

  test("an unknown path offline gets a page from the app, not a network error", async ({ page, context }) => {
    await page.goto("/");
    await waitForServiceWorker(page);
    await context.setOffline(true);
    const response = await page.goto("/finnes-ikke");
    expect(response?.fromServiceWorker()).toBe(true);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.hjem.title"] })).toBeVisible();
  });

  test("app start asks for persistent storage", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { persistCalls: string[] };
      w.persistCalls = [];
      const storage = navigator.storage;
      for (const name of ["persist", "persisted"] as const) {
        const original = storage[name].bind(storage);
        storage[name] = () => {
          w.persistCalls.push(name);
          return original();
        };
      }
    });
    await page.goto("/");
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { persistCalls: string[] }).persistCalls.length))
      .toBeGreaterThan(0);
  });

  test("a service worker controls the page and precaches the six page routes", async ({ page }) => {
    await page.goto("/");
    await waitForServiceWorker(page);
    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        for (const request of await (await caches.open(name)).keys()) urls.push(new URL(request.url).pathname);
      }
      return urls;
    });
    for (const path of ["/", "/plan", "/fremgang", "/buddy", "/komponenter", "/rom"]) expect(cached).toContain(path);
    expect(cached.some((p) => p.endsWith(".woff2"))).toBe(true);
  });
});

test.describe("connectivity changes", () => {
  test("offline and back online: indicator, one Toast and one status message per change", async ({
    page,
    context,
  }) => {
    await page.goto("/plan");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await waitForServiceWorker(page);
    await recordAnnouncements(page);
    await expect(indicator(page)).toHaveCount(0);

    await context.setOffline(true);
    await expect(indicator(page)).toBeVisible();
    await expect(page.locator(".toast")).toHaveText(ui["offline.status"]);
    await expect(page.getByRole("status")).toHaveText(ui["offline.status"]);

    await expect.poll(() => announcements(page)).toEqual({
      statuses: [ui["offline.status"]],
      toasts: [ui["offline.status"]],
    });

    // A repeated event for the same state changes nothing. Proven by the next change:
    // every Toast mount is recorded, so a duplicate would show up before "Tilkoblet igjen."
    await page.evaluate(() => {
      window.dispatchEvent(new Event("offline"));
      window.dispatchEvent(new Event("offline"));
    });

    await context.setOffline(false);
    await expect(indicator(page)).toHaveCount(0);
    await expect(page.locator(".toast")).toHaveText(ui["online.status"]);
    await expect(page.getByRole("status")).toHaveText(ui["online.status"]);
    await expect.poll(() => announcements(page)).toEqual({
      statuses: [ui["offline.status"], ui["online.status"]],
      toasts: [ui["offline.status"], ui["online.status"]],
    });
  });

  test("tapping the indicator toggles the explanation; axe stays clean", async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await waitForServiceWorker(page);
    await context.setOffline(true);
    await expect(indicator(page)).toBeVisible();
    await expect(indicator(page)).toHaveAttribute("aria-expanded", "false");

    await indicator(page).click();
    await expect(indicator(page)).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText(ui["offline.explanation"])).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    await indicator(page).click();
    await expect(page.getByText(ui["offline.explanation"])).toHaveCount(0);

    // Closed for good when the connection comes back.
    await indicator(page).click();
    await context.setOffline(false);
    await expect(page.getByText(ui["offline.explanation"])).toHaveCount(0);
  });
});

test.describe("installable", () => {
  test("the manifest is standalone, bokmål, unlocked orientation, with valid icons", async ({ request }) => {
    const response = await request.get("/manifest.webmanifest");
    expect(response.status()).toBe(200);
    const manifest = await response.json();
    expect(manifest).toMatchObject({
      name: ui["app.name"],
      display: "standalone",
      lang: "nb",
      start_url: "/",
      theme_color: "#1D4A4C",
      background_color: "#C4734A",
    });
    expect(manifest).not.toHaveProperty("orientation");
    for (const icon of [...manifest.icons, { src: "/icons/apple-touch-icon.png" }]) {
      const image = await request.get(icon.src);
      expect(image.status(), icon.src).toBe(200);
      expect(image.headers()["content-type"]).toBe("image/png");
    }
  });

  test("Chrome reports no installability errors", async ({ page, context }) => {
    await page.goto("/");
    await waitForServiceWorker(page);
    const cdp = await context.newCDPSession(page);
    const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
    expect(installabilityErrors).toEqual([]);
  });
});

test.describe("local data store", () => {
  test.use({ timezoneId: "Europe/Oslo" });

  test("first start creates user-settings with the time zone and one matching outbox entry", async ({ page }) => {
    await page.goto("/");
    const read = () =>
      page.evaluate(
        () =>
          new Promise<{ settings: unknown[]; outbox: unknown[]; deviceId: unknown }>((resolve, reject) => {
            const open = indexedDB.open("reproute");
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
              const idb = open.result;
              const names = ["userSettings", "outbox", "deviceSettings"];
              if (!names.every((n) => idb.objectStoreNames.contains(n))) {
                idb.close();
                resolve({ settings: [], outbox: [], deviceId: null });
                return;
              }
              const tx = idb.transaction(names, "readonly");
              const all = (n: string) => tx.objectStore(n).getAll();
              const s = all("userSettings");
              const o = all("outbox");
              const d = tx.objectStore("deviceSettings").get("deviceId");
              tx.oncomplete = () => {
                idb.close();
                resolve({ settings: s.result, outbox: o.result, deviceId: d.result?.value ?? null });
              };
            };
          }),
      );
    await waitForAppStart(page);
    const { settings, outbox, deviceId } = await read();
    expect(deviceId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(settings).toHaveLength(1);
    const record = settings[0] as Record<string, unknown>;
    expect(record).toMatchObject({ id: "user-settings", timeZone: "Europe/Oslo", deviceId, deletedAt: null, schemaVersion: 1 });
    // The first entry is user-settings itself; the plan seed (hjem.spec.ts) follows it.
    expect(outbox[0]).toEqual({
      seq: 1,
      id: "user-settings",
      type: "UserSettings",
      schemaVersion: 1,
      updatedAt: expect.any(String),
      deviceId,
      deletedAt: null,
      data: { timeZone: "Europe/Oslo" },
    });
    const userSettingsEntries = outbox.filter((e) => (e as { id: string }).id === "user-settings");
    // The latest user-settings entry matches the stored record.
    expect(userSettingsEntries.at(-1)).toMatchObject({ updatedAt: record.updatedAt, data: { timeZone: "Europe/Oslo" } });

    // A second start writes nothing new.
    await page.reload();
    await waitForAppStart(page);
    expect((await read()).outbox).toHaveLength(outbox.length);
  });
});

test.describe("Home Screen invitation", () => {
  test("never shows on Chromium", async ({ page }) => {
    await page.goto("/");
    await waitForAppStart(page);
    await expect(page.getByText(ui["install.invite"])).toHaveCount(0);
  });

  test.describe("on iPhone Safari", () => {
    test.use({ userAgent: IPHONE_SAFARI, viewport: { width: 375, height: 812 } });

    test("shows on Hjem, is accessible, and stays away after Ok and a reload", async ({ page }) => {
      await page.goto("/");
      const invite = page.getByText(ui["install.invite"]);
      await expect(invite).toBeVisible();
      // The invite takes the greeting's place in the one Speech box.
      await expect(page.getByText(GREETING)).toHaveCount(0);
      expect(await axeViolations(page)).toEqual([]);
      expect(await smallControls(page)).toEqual([]);

      // Only on Hjem.
      await page.goto("/plan");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(ui["install.invite"])).toHaveCount(0);

      await page.goto("/");
      await page.getByRole("button", { name: ui["install.ok"], exact: true }).click();
      await expect(invite).toHaveCount(0);
      await expect(page.getByText(GREETING)).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
      await expect.poll(() => readDeviceSetting(page, "homeScreenInviteDismissed")).toBe(true);

      await page.reload();
      await waitForAppStart(page);
      expect(await readDeviceSetting(page, "homeScreenInviteDismissed")).toBe(true);
      await expect(page.getByText(ui["install.invite"])).toHaveCount(0);
    });

    test("does not show when running from the Home Screen", async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      });
      await page.goto("/");
      await waitForAppStart(page);
      expect(await readDeviceSetting(page, "homeScreenInviteDismissed")).toBeNull();
      await expect(page.getByText(ui["install.invite"])).toHaveCount(0);
    });
  });
});
