import { defineConfig, devices } from "@playwright/test";

// Runs against an already running stack (`docker compose up`), through Caddy.
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // Safari on an iPhone (WebKit with touch): the engine the app is really used on. It runs the specs
    // that pass there (Hjem, Fremgang and the other phone-facing screens). The rest fail on WebKit for
    // reasons of the tests (Tab skips buttons in Safari, mouse-drag Joystick gestures, Chromium-only
    // checks) and are listed in `.logs/<user>/issues.md` to be triaged and moved in one by one.
    {
      name: "webkit-iphone",
      // The service worker is blocked here: in WebKit a request from a page it controls slips past
      // `page.route`, so the fake `register` answer (e2e/fixtures.ts) would never apply and every
      // run would make real accounts. The offline specs run in Chromium.
      use: { ...devices["iPhone 15"], serviceWorkers: "block" },
      testMatch: /(a11y|bytt|fremgang|hjem|mood|okt-detalj|progress|smoke|stale|streak)\.spec\.ts/,
    },
  ],
});
