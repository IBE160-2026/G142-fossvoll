import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import buddy from "../../content/buddy.nb.json" with { type: "json" };
import { axeViolations, smallControls, ui } from "./views";

const line = (category: string) => {
  const found = buddy.lines.find((l) => l.category === category)!;
  return "textNoName" in found && found.textNoName ? found.textNoName : found.text;
};
// A fresh install is in its first Week, so the Speech box shows the first-week line.
const GREETING = line("first-week");
const NEXT_A = ui["hjem.next"].replace("{workout}", "Helkropp A");

const startButton = (page: Page) => page.getByRole("button", { name: new RegExp(ui["hjem.start"], "i") });
const buddyImage = (page: Page) => page.getByRole("img", { name: ui["buddy.a11y.happy"], exact: true });
const xpBar = (page: Page) => page.getByRole("progressbar", { name: ui["xp.bar.label"] });

async function waitForAppStart(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-app-started", "true");
}

/** Waits until the service worker has installed (precache done) and controls the page. */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
  });
}

/** Whether the page can scroll sideways (robust under CSS zoom). */
const scrollsSideways = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(10_000, window.scrollY);
    const x = window.scrollX;
    window.scrollTo(0, window.scrollY);
    return x > 0;
  });

/** Every record in the plan stores, straight from IndexedDB. */
const readStores = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Record<string, Record<string, unknown>[]>>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const names = ["userSettings", "splits", "workouts", "events", "outbox"];
          if (!names.every((n) => idb.objectStoreNames.contains(n))) {
            idb.close();
            resolve({});
            return;
          }
          const tx = idb.transaction(names, "readonly");
          const requests = names.map((n) => [n, tx.objectStore(n).getAll()] as const);
          tx.oncomplete = () => {
            idb.close();
            resolve(Object.fromEntries(requests.map(([n, r]) => [n, r.result])));
          };
        };
      }),
  );

test.describe("Hjem on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a fresh install shows the HUD, idle Buddy, the greeting, START ØKT and the next Workout without scrolling", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText(GREETING)).toBeVisible();
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();

    const header = page.getByRole("banner");
    await expect(header.getByText(`${ui["hud.level"]} 1`)).toBeInViewport({ ratio: 1 });
    await expect(header.getByText(ui["hud.next-level"].replace("{level}", "2"))).toBeVisible();
    await expect(xpBar(page)).toBeInViewport({ ratio: 1 });
    await expect(xpBar(page)).toHaveAttribute("aria-valuenow", "0");
    await expect(xpBar(page)).toHaveAttribute("aria-valuetext", "0 XP");
    await expect(xpBar(page)).toHaveAccessibleDescription(ui["xp.bar.description"]);
    await expect(header.getByText(ui["app.name"], { exact: true })).toHaveCount(0);

    await expect(buddyImage(page)).toHaveCount(1);
    await expect(buddyImage(page)).toBeVisible();
    // The scene crops Buddy's two empty top art rows, as in the mock.
    await expect(page.locator(".room-scene")).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(GREETING)).toBeInViewport({ ratio: 1 });
    await expect(startButton(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(NEXT_A, { exact: true }).locator("..")).toBeInViewport({ ratio: 1 });
    await expect(startButton(page)).toHaveAccessibleDescription(NEXT_A);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // The one h1 is "Hjem", visually hidden, in <main>.
    const h1 = page.getByRole("main").getByRole("heading", { level: 1, name: ui["screen.hjem.title"] });
    await expect(h1).toHaveCount(1);
    expect(await h1.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);

    // The Ukemål card: three empty pips (goal 3 from onboarding) and the line, above START ØKT.
    const card = page.getByRole("region", { name: ui["ukemal.title"] });
    await expect(card.getByText(ui["ukemal.line"].replace("{n}", "0").replace("{goal}", "3"), { exact: true })).toBeVisible();
    await expect(card.locator(".ukemal-pip")).toHaveCount(3);
    await expect(card.locator(".ukemal-pip[data-filled=true]")).toHaveCount(0);

    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
  });

  test("START ØKT stays fully visible with the Ukemål card", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("region", { name: ui["ukemal.title"] })).toBeVisible();
    await expect(startButton(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(NEXT_A, { exact: true }).locator("..")).toBeInViewport({ ratio: 1 });
  });
});

test.describe("Hjem on a tablet", () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test("the scene is on the left, the Ukemål card and START ØKT on the right", async ({ page }) => {
    await page.goto("/");
    const scene = await page.locator(".room-scene").boundingBox();
    const card = await page.getByRole("region", { name: ui["ukemal.title"] }).boundingBox();
    const start = await startButton(page).boundingBox();
    expect(scene).not.toBeNull();
    expect(card!.x).toBeGreaterThanOrEqual(scene!.x + scene!.width - 1);
    expect(start!.x).toBeGreaterThanOrEqual(scene!.x + scene!.width - 1);
    expect(await scrollsSideways(page)).toBe(false);
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("seeded plan", () => {
  test("IndexedDB holds the Split, 2 Workouts, one SplitChosen and activeSplitId, each with an outbox entry", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForAppStart(page);
    const stores = await readStores(page);
    expect(stores.splits).toHaveLength(1);
    const split = stores.splits[0];
    expect(split).toMatchObject({ templateId: "split.full-body-ab", deletedAt: null, schemaVersion: 1 });
    expect(stores.userSettings).toEqual([expect.objectContaining({ id: "user-settings", activeSplitId: split.id })]);
    const workouts = [...stores.workouts].sort((a, b) => (a.position as number) - (b.position as number));
    expect(workouts.map((w) => [w.splitId, w.position, w.templateId])).toEqual([
      [split.id, 0, "workout.full-body-a"],
      [split.id, 1, "workout.full-body-b"],
    ]);
    const goalChange = stores.events.find((e) => e.type === "GoalChange")!;
    expect(goalChange).toBeDefined();
    const splitEvents = stores.events.filter((e) => e.type !== "GoalChange");
    expect(splitEvents).toEqual([
      expect.objectContaining({ type: "SplitChosen", data: { splitId: split.id, templateId: "split.full-body-ab" } }),
    ]);
    const event = splitEvents[0];
    const outbox = stores.outbox.map((e) => [e.type, e.id]);
    expect(outbox).toEqual([
      ["UserSettings", "user-settings"],
      ["BuddyLook", "buddy-look"],
      ["GoalChange", goalChange.id],
      ["Split", split.id],
      ["Workout", workouts[0].id],
      ["Workout", workouts[1].id],
      ["SplitChosen", event.id],
      ["UserSettings", "user-settings"],
    ]);
    expect(stores.outbox[6]).toMatchObject({ updatedAt: event.occurredAt, deletedAt: null });

    // A later start writes nothing.
    await page.reload();
    await waitForAppStart(page);
    expect((await readStores(page)).outbox).toHaveLength(8);
  });
});

test.describe("window sky", () => {
  test.use({ timezoneId: "Europe/Oslo" });

  test("follows the local time and re-checks each minute", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-09T20:59:10+01:00") });
    await page.goto("/");
    const scene = page.locator(".room-scene");
    await expect(scene).toHaveAttribute("data-sky", "evening");
    await page.clock.fastForward("01:00");
    await expect(scene).toHaveAttribute("data-sky", "night");
  });

  for (const [time, sky] of [
    ["06:59", "night"],
    ["07:00", "day"],
    ["17:59", "day"],
    ["18:00", "evening"],
  ] as const) {
    test(`${time} is ${sky}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(`2026-12-09T${time}:30+01:00`));
      await page.goto("/");
      await expect(page.locator(".room-scene")).toHaveAttribute("data-sky", sky);
    });
  }

  test("only the sky colour changes", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-09T22:00:00+01:00"));
    await page.goto("/");
    await expect(page.locator(".room-scene")).toHaveAttribute("data-sky", "night");
    const fills = await page.locator(".room-scene path").evaluateAll((paths) => paths.map((p) => getComputedStyle(p).fill));
    expect(fills).toContain("rgb(43, 58, 102)");
    // The water bottle keeps the day-sky colour: only the window follows the sky.
    expect(fills).toContain("rgb(188, 217, 224)");
  });
});

test.describe("START ØKT label size", () => {
  for (const [width, size] of [
    [320, "20px"],
    [375, "20px"],
    [1280, "30px"],
  ] as const) {
    test(`${size} at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/");
      const label = startButton(page).locator(".btn-label");
      await expect(label).toBeVisible();
      expect(await label.evaluate((el) => getComputedStyle(el).fontSize)).toBe(size);
    });
  }
});

test.describe("reflow and motion", () => {
  test("no horizontal scroll at 320 px or at 200 % text", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    await expect(page.getByText(GREETING)).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);

    // 200 %: twice the size of everything in a 640 px window (320 CSS px of layout).
    await page.setViewportSize({ width: 640, height: 1280 });
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await expect(page.getByText(GREETING)).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("happy Buddy waves (two stepped frames); reduced motion keeps him still on the first frame", async ({ page }) => {
    await page.goto("/");
    const strip = buddyImage(page).locator("svg");
    expect(await strip.evaluate((el) => getComputedStyle(el).animationName)).toBe("buddy-walk");
    // One frame of the strip at Hjem's 6×.
    expect(await strip.evaluate((el) => getComputedStyle(el).getPropertyValue("--buddy-frame").trim())).toBe("144px");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    const still = buddyImage(page).locator("svg");
    await expect(still).toBeVisible();
    expect(await still.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    // The first frame: the strip is not shifted.
    expect(await still.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });
});

// This one needs the real service worker, which the WebKit project blocks for the other specs
// (see playwright.config.ts); onboarding then really registers a fresh, unique account.
test.describe("offline", () => {
  test.use({ serviceWorkers: "allow" });

  test("Hjem renders offline after one online visit", async ({ page, context }) => {
    await page.goto("/");
    await waitForServiceWorker(page);
    await waitForAppStart(page);
    await context.setOffline(true);
    const response = await page.reload();
    expect(response?.fromServiceWorker()).toBe(true);
    await expect(buddyImage(page)).toBeVisible();
    await expect(page.getByText(GREETING)).toBeVisible();
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    await expect(startButton(page)).toBeVisible();
    await expect(page.getByRole("button", { name: ui["offline.indicator"] })).toBeVisible();
    await expect(xpBar(page)).toBeVisible();
  });
});

