// Story 8.3: download my data, against the real backend. Plain Playwright `test`; every account
// has a unique email.
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import { localSets, logSets, pending, signedUp } from "./account-flows";
import { uniqueEmail } from "./fixtures";
import { axeViolations, smallControls, ui } from "./views";

const OFFLINE_LINE = buddyContent.lines.find((l) => l.category === "export-offline")!.text;
const konto = (page: Page) => page.getByRole("region", { name: ui["innstillinger.konto.title"], exact: true });
const downloadButton = (page: Page) => konto(page).getByRole("button", { name: ui["account.export.open"], exact: true });

test.describe("download my data", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("syncs first, then the file is a download holding the Sets I logged", async ({ page }) => {
    const address = uniqueEmail();
    await signedUp(page, address);
    await logSets(page, 2);
    // Not synced yet, maybe: the download tries one sync first, so the file is complete.
    await page.goto("/buddy/innstillinger");
    await expect(downloadButton(page)).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), downloadButton(page).click()]);
    expect(download.suggestedFilename()).toMatch(/^reproute-data-\d{4}-\d{2}-\d{2}\.json$/);
    const path = await download.path();
    const file = JSON.parse(await readFile(path, "utf8")) as {
      format: string;
      account: { email: string; createdAt: string };
      records: { type: string; data: { weightKg?: number } }[];
    };
    expect(file.format).toBe("reproute-export");
    expect(file.account.email).toBe(address);
    const sets = file.records.filter((r) => r.type === "Set");
    expect(sets).toHaveLength(await localSets(page));
    expect(sets.length).toBeGreaterThanOrEqual(2);
    expect(sets.every((s) => s.data.weightKg === 60)).toBe(true);
    expect(file.records.some((r) => r.type === "SessionStarted")).toBe(true);
    expect(JSON.stringify(file)).not.toMatch(/password|\$2[aby]\$|token/i);
    await expect.poll(() => pending(page)).toBe(0);
    // The service worker never keeps an API answer: the file must not linger in Cache Storage.
    const cachedApi = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        for (const request of await (await caches.open(name)).keys()) urls.push(new URL(request.url).pathname);
      }
      return urls.filter((path) => path.startsWith("/api/"));
    });
    expect(cachedApi).toEqual([]);

    // Never shown inside the app: still on Innstillinger, with a line that says it is done.
    await expect(page).toHaveURL(/\/buddy\/innstillinger$/);
    await expect(konto(page).getByText(ui["account.export.done"], { exact: true })).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
  });

  test("an old API answer left in Cache Storage by an earlier build is removed at the next start", async ({ page }) => {
    await signedUp(page, uniqueEmail());
    await page.evaluate(async () => {
      const cache = await caches.open("serwist-runtime-old-build");
      await cache.put("/api/sync/pull?cursor=1", new Response("{}"));
      await cache.put("/api/identity/export", new Response("{}"));
      await cache.put("/some-page-asset.js", new Response("//"));
    });
    const stored = () =>
      page.evaluate(async () => {
        const paths: string[] = [];
        for (const name of await caches.keys()) {
          for (const request of await (await caches.open(name)).keys()) paths.push(new URL(request.url).pathname);
        }
        return paths;
      });
    expect((await stored()).filter((path) => path.startsWith("/api/"))).toHaveLength(2);
    await page.reload();
    await expect.poll(async () => (await stored()).filter((path) => path.startsWith("/api/"))).toEqual([]);
    // Only API answers go; the rest of the cache stays.
    expect(await stored()).toContain("/some-page-asset.js");
  });

  test("offline: Buddy says the download needs a connection, and nothing is lost", async ({ page, context }) => {
    await signedUp(page, uniqueEmail());
    await logSets(page, 1);
    await page.goto("/buddy/innstillinger");
    await expect(downloadButton(page)).toBeVisible();
    const held = await localSets(page);
    await context.setOffline(true);
    let downloaded = false;
    page.on("download", () => (downloaded = true));
    await downloadButton(page).click();
    await expect(page.getByText(OFFLINE_LINE, { exact: true })).toBeVisible();
    expect(downloaded).toBe(false);
    expect(await localSets(page)).toBe(held);
    expect(await axeViolations(page)).toEqual([]);
    await context.setOffline(false);
  });

  test("a failing server shows a line and loses nothing", async ({ page, context }) => {
    await signedUp(page, uniqueEmail());
    await logSets(page, 1);
    await page.goto("/buddy/innstillinger");
    // On the context, so a request made by the service worker is answered too.
    await context.route("**/api/identity/export", (route) =>
      route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { code: "internal", message: "x" } }) }),
    );
    const held = await localSets(page);
    let downloaded = false;
    page.on("download", () => (downloaded = true));
    await downloadButton(page).click();
    await expect(konto(page).getByText(ui["account.export.failed"], { exact: true })).toBeFocused();
    expect(downloaded).toBe(false);
    expect(await localSets(page)).toBe(held);
    // The button still works: the next try gets the real answer.
    await context.unroute("**/api/identity/export");
    const [download] = await Promise.all([page.waitForEvent("download"), downloadButton(page).click()]);
    expect(download.suggestedFilename()).toMatch(/\.json$/);
  });
});
