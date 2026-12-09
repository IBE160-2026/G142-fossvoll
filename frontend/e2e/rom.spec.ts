import { expect, test, type Page } from "@playwright/test";
import { axeViolations, ROOM_VIEW, smallControls, ui } from "./views";

const NEXT_A = ui["hjem.next"].replace("{workout}", "Helkropp A");
const PROGRESS_1 = ui["rom.progress"].replace("{n}", "1").replace("{total}", "6");

/** The tags' accessible names for Helkropp A, in station order. */
const TAGS_A = [
  "Benkpress, øvelse 1 av 6, neste",
  "Knebøy, øvelse 2 av 6. Knebøystativ, også Skulderpress",
  "Bicepscurl, øvelse 4 av 6",
  "Nedtrekk, øvelse 5 av 6",
  "Triceps pushdown, øvelse 6 av 6",
];

const startButton = (page: Page) => page.getByRole("button", { name: new RegExp(ui["hjem.start"], "i") });
const backButton = (page: Page) => page.getByRole("button", { name: ui["a11y.back"], exact: true });
const garderobe = (page: Page) => page.getByRole("button", { name: ui["rom.garderobe.name"], exact: true });
const tag = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog", { name: ui["rom.finish-empty.question"] });
const edgeChip = (page: Page) => page.locator(".edge-chip");

/** The width of one frame of Buddy's idle strip, set for his scale. */
const buddyFrame = (page: Page) =>
  page
    .getByRole("img", { name: ui["buddy.a11y.happy"], exact: true })
    .locator(".buddy-idle")
    .evaluate((el) => getComputedStyle(el).getPropertyValue("--buddy-frame").trim());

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

/** Fresh install → Hjem → START ØKT → the Gym Room. */
async function startSession(page: Page) {
  await page.goto("/");
  await waitForAppStart(page);
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await startButton(page).click();
  await expect(page).toHaveURL(/\/rom$/);
  await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
}

/** Whether the page can scroll sideways (robust under CSS zoom). */
const scrollsSideways = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(10_000, window.scrollY);
    const x = window.scrollX;
    window.scrollTo(0, window.scrollY);
    return x > 0;
  });

/** The Session events, straight from IndexedDB. */
const readSessionEvents = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ events: Record<string, unknown>[]; outbox: Record<string, unknown>[] }>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["events", "outbox"], "readonly");
          const events = tx.objectStore("events").getAll();
          const outbox = tx.objectStore("outbox").getAll();
          tx.oncomplete = () => {
            idb.close();
            const session = (e: Record<string, unknown>) => e.type === "SessionStarted" || e.type === "SessionFinished";
            resolve({ events: events.result.filter(session), outbox: outbox.result.filter(session) });
          };
        };
      }),
  );

test.describe("START ØKT on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("opens the Gym Room for Helkropp A from a fresh install", async ({ page }) => {
    await startSession(page);

    await expect(page).toHaveTitle(ROOM_VIEW.title("Helkropp A"));
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const main = page.getByRole("main");
    await expect(main.getByText(PROGRESS_1, { exact: true })).toBeVisible();
    // Hjem's <h1> → the room's <h1> takes focus on the view change.
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    // Full screen: no Tab bar.
    await expect(page.getByRole("navigation", { name: ui["tab.nav.label"] })).toHaveCount(0);

    // Buddy at the door, NESTE over Benkpress, 5 tagged stations, the Garderobe at the far end.
    await expect(page.getByRole("img", { name: ui["buddy.a11y.happy"], exact: true })).toBeVisible();
    await expect(page.locator(".next-marker")).toBeVisible();
    await expect(page.locator(".next-marker")).toHaveAttribute("aria-hidden", "true");
    const tags = main.locator(".station-tag");
    await expect(tags).toHaveCount(5);
    for (const [i, name] of TAGS_A.entries()) await expect(tags.nth(i)).toHaveAccessibleName(name);
    await expect(tags).toHaveText(["Benkpress", "Knebøy", "Bicepscurl", "Nedtrekk", "Triceps pushdown"]);
    await expect(main.locator(".station-tag-badge")).toHaveText(["1", "2", "4", "5", "6"]);
    await expect(main.locator(".station-tag-badge[data-next]")).toHaveText("1");
    // Only the shared Knebøystativ has the second tag edge.
    await expect(main.locator("[data-shared] .station-tag-shared")).toHaveCount(1);
    await expect(main.locator(".station-tag-slot").nth(1).locator(".station-tag-shared")).toHaveCount(1);
    await expect(garderobe(page)).toHaveCount(1);
    await expect(edgeChip(page)).toHaveText("5 til");
    await expect(edgeChip(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator(".room-edge-fade-end")).toHaveCount(1);
    await expect(page.locator(".room-edge-fade-start")).toHaveCount(0);

    // The NESTE marker sits over the bench, the first station.
    const marker = await page.locator(".next-marker").boundingBox();
    const bench = await tags.nth(0).boundingBox();
    expect(Math.abs(marker!.x + marker!.width / 2 - (bench!.x + bench!.width / 2))).toBeLessThanOrEqual(2);
    expect(marker!.y + marker!.height).toBeLessThan(bench!.y);

    // Room art at 3×: Buddy is 72 × 96.
    const buddy = await page.getByRole("img", { name: ui["buddy.a11y.happy"], exact: true }).boundingBox();
    expect([buddy!.width, buddy!.height]).toEqual([72, 96]);
    expect(await buddyFrame(page)).toBe("72px");

    // IndexedDB: one SessionStarted with the snapshot of Helkropp A, and its outbox entry.
    const { events, outbox } = await readSessionEvents(page);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: "SessionStarted",
      schemaVersion: 1,
      data: {
        templateId: "workout.full-body-a",
        source: "rotation",
        localStartDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        timeZone: expect.any(String),
        exercises: [
          { exerciseId: "exercise.bench-press-barbell", plannedSets: 3, equipmentId: "equipment.barbell-bench" },
          { exerciseId: "exercise.squat-barbell", plannedSets: 3, equipmentId: "equipment.squat-rack" },
          { exerciseId: "exercise.shoulder-press-barbell", plannedSets: 3, equipmentId: "equipment.squat-rack" },
          { exerciseId: "exercise.biceps-curl-dumbbell", plannedSets: 3, equipmentId: "equipment.dumbbell-rack" },
          { exerciseId: "exercise.lat-pulldown-machine", plannedSets: 3, equipmentId: "equipment.lat-pulldown-machine" },
          { exerciseId: "exercise.triceps-pushdown-cable", plannedSets: 3, equipmentId: "equipment.cable-machine" },
        ],
      },
    });
    expect(outbox).toEqual([expect.objectContaining({ id: events[0].id, type: "SessionStarted" })]);

    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("START ØKT again resumes the open Session: same id, still one event", async ({ page }) => {
    await startSession(page);
    const before = await readSessionEvents(page);
    await page.goto("/");
    await waitForAppStart(page);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(page.getByText(PROGRESS_1, { exact: true })).toBeVisible();
    const after = await readSessionEvents(page);
    expect(after.events).toHaveLength(1);
    expect(after.events[0].id).toBe(before.events[0].id);
    expect(after.outbox).toHaveLength(1);
  });

  test("Back → Fortsett → Back → Avslutt: one zero-Set finish, Hjem, still Helkropp A", async ({ page }) => {
    await startSession(page);
    const sessionId = (await readSessionEvents(page)).events[0].id;

    await backButton(page).click();
    await expect(dialog(page)).toBeVisible();
    const keep = page.getByRole("button", { name: ui["rom.finish-empty.continue"] });
    await expect(keep).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    await keep.click();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/rom$/);
    expect((await readSessionEvents(page)).events).toHaveLength(1);

    await backButton(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.getByRole("button", { name: ui["rom.finish-empty.finish"], exact: true }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("main").getByRole("heading", { level: 1, name: ui["screen.hjem.title"] })).toBeFocused();
    await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
    const { events, outbox } = await readSessionEvents(page);
    expect(events.filter((e) => e.type === "SessionFinished")).toEqual([
      expect.objectContaining({ id: sessionId, data: { loggedSetCount: 0, finishedAt: expect.any(String) } }),
    ]);
    expect(outbox.map((e) => [e.type, e.id])).toEqual([
      ["SessionStarted", sessionId],
      ["SessionFinished", sessionId],
    ]);

    // The room is closed: /rom now replaces itself with Hjem.
    await page.goto(ROOM_VIEW.path);
    await expect(page).toHaveURL(/\/$/);
  });

  test("the Garderobe asks too; Esc keeps the Session", async ({ page }) => {
    await startSession(page);
    // At 375 px the Garderobe is past the edge: focus pans to it (walking comes in Story 1.6).
    await garderobe(page).focus();
    await expect(garderobe(page)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/rom$/);
    expect((await readSessionEvents(page)).events).toHaveLength(1);
  });

  test("tab order: Back, the station tags in order, the Garderobe; focus pans the camera", async ({ page }) => {
    await startSession(page);
    await backButton(page).focus();
    const order: string[] = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? ""));
      const focused = page.locator(":focus");
      // The camera brings each focused control into view.
      await expect(focused).toBeInViewport({ ratio: 1 });
    }
    expect(order).toEqual([...TAGS_A, ui["rom.garderobe.name"]]);

    // At the far end: the Edge chip points back ("◀ 5 til"); the end fade and chip are gone.
    await expect(page.locator(".edge-chip-start")).toHaveText("5 til");
    await expect(page.locator(".edge-chip-end")).toHaveCount(0);
    await expect(page.locator(".room-edge-fade-start")).toHaveCount(1);
    expect(await scrollsSideways(page)).toBe(false);

    // Back to the first tag: the camera pans back; Enter only keeps it focused (no walking yet).
    await tag(page, TAGS_A[0]).focus();
    await expect(tag(page, TAGS_A[0])).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(tag(page, TAGS_A[0])).toBeFocused();
    // Centred on the bench tag: the rack is in view too, 3 Exercises are past the end.
    await expect(page.locator(".edge-chip-end")).toHaveText("3 til");
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/rom$/);
  });

  test("reduced motion: the camera pan is instant", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    const world = page.locator(".room-world");
    expect(await world.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    await garderobe(page).focus();
    await expect(garderobe(page)).toBeInViewport({ ratio: 1 });
  });
});

test("Hjem's Neste follows the Session history: a finish with 1 Set makes it Helkropp B", async ({ page }) => {
  await startSession(page);
  const sessionId = (await readSessionEvents(page)).events[0].id as string;
  await page.evaluate(
    (id) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("events", "readwrite");
          const finishedAt = new Date().toISOString();
          tx.objectStore("events").add({
            id,
            type: "SessionFinished",
            occurredAt: finishedAt,
            deviceId: "e2e",
            schemaVersion: 1,
            data: { loggedSetCount: 1, finishedAt },
          });
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    sessionId,
  );
  await page.goto("/");
  await expect(page.getByText(ui["hjem.next"].replace("{workout}", "Helkropp B"), { exact: true })).toBeVisible();
});

test("a failed start write stores nothing and stays on Hjem; the next tap opens the room", async ({ page }) => {
  // The first SessionStarted outbox entry throws, which rolls back the whole start.
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    let failed = false;
    IDBObjectStore.prototype.add = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (!failed && this.name === "outbox" && (value as { type?: string } | null)?.type === "SessionStarted") {
        failed = true;
        throw new DOMException("outbox add failed (e2e)", "UnknownError");
      }
      return add.call(this, value, key);
    };
  });
  await page.goto("/");
  await waitForAppStart(page);
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await startButton(page).click();
  // No navigation, nothing stored.
  await expect.poll(() => readSessionEvents(page)).toEqual({ events: [], outbox: [] });
  await expect(page).toHaveURL(/\/$/);

  await startButton(page).click();
  await expect(page).toHaveURL(/\/rom$/);
  await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
  expect((await readSessionEvents(page)).events).toHaveLength(1);
});

test("at 1280 px the whole room fits: no Edge chip", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await startSession(page);
  await expect(page.locator(".station-tag")).toHaveCount(5);
  for (const name of TAGS_A) await expect(tag(page, name)).toBeInViewport({ ratio: 1 });
  await expect(garderobe(page)).toBeInViewport({ ratio: 1 });
  await expect(edgeChip(page)).toHaveCount(0);
  // A tap on a tag only focuses it.
  await tag(page, TAGS_A[3]).click();
  await expect(tag(page, TAGS_A[3])).toBeFocused();
  await expect(page).toHaveURL(/\/rom$/);
  await expect(page.locator(".room-edge-fade-start, .room-edge-fade-end")).toHaveCount(0);
  expect(await axeViolations(page)).toEqual([]);
});

test.describe("reflow", () => {
  test("320 px and 200 % text: axe clean, no sideways page scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await startSession(page);
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);

    await page.setViewportSize({ width: 640, height: 1280 });
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await expect(page.getByText(PROGRESS_1, { exact: true })).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("812 × 375 landscape: the room drops to 2× and the page never scrolls sideways", async ({ page }) => {
    await page.setViewportSize({ width: 812, height: 375 });
    await startSession(page);
    const buddy = await page.getByRole("img", { name: ui["buddy.a11y.happy"], exact: true }).boundingBox();
    expect([buddy!.width, buddy!.height]).toEqual([48, 64]);
    expect(await buddyFrame(page)).toBe("48px");
    for (const name of TAGS_A) await expect(tag(page, name)).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
    expect(await axeViolations(page)).toEqual([]);
  });
});

test("/rom with no open Session replaces itself with Hjem", async ({ page }) => {
  await page.goto(ROOM_VIEW.path);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: ui["screen.hjem.title"] })).toHaveCount(1);
});

test("/rom renders offline after one online visit", async ({ page, context }) => {
  await startSession(page);
  await waitForServiceWorker(page);
  await context.setOffline(true);
  const response = await page.reload();
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
  await expect(page.locator(".station-tag")).toHaveCount(5);
  await expect(page).toHaveTitle(ROOM_VIEW.title("Helkropp A"));
});
