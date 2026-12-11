// Shared Gym Room helpers for the e2e specs (Stories 1.5–1.8).
import { expect, type Page } from "@playwright/test";
import { ui } from "./views";

export const NEXT_A = ui["hjem.next"].replace("{workout}", "Helkropp A");
export const PROGRESS_1 = ui["rom.progress"].replace("{n}", "1").replace("{total}", "6");

/** The tags' accessible names for Helkropp A, in station order. */
export const TAGS_A = [
  "Benkpress, øvelse 1 av 6, neste",
  "Knebøy, øvelse 2 av 6. Knebøystativ, også Skulderpress",
  "Bicepscurl, øvelse 4 av 6",
  "Nedtrekk, øvelse 5 av 6",
  "Triceps pushdown, øvelse 6 av 6",
];

export const startButton = (page: Page) => page.getByRole("button", { name: new RegExp(ui["hjem.start"], "i") });
export const backButton = (page: Page) => page.getByRole("button", { name: ui["a11y.back"], exact: true });
export const garderobe = (page: Page) => page.getByRole("button", { name: ui["rom.garderobe.name"], exact: true });
export const tag = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const dialog = (page: Page) => page.getByRole("dialog", { name: ui["rom.finish-empty.question"] });
export const edgeChip = (page: Page) => page.locator(".edge-chip");
export const buddy = (page: Page) => page.getByRole("img", { name: ui["buddy.a11y.happy"], exact: true });
export const room = (page: Page) => page.locator(".room-viewport");
export const joystick = (page: Page) => page.locator(".joystick");

/** Room slots are 56 art px wide: the door is slot 0, the stations 1–5, the Garderobe 6. */
export const SLOT_ART_WIDTH = 56;

/**
 * Where Buddy's centre is, in slots from the room's start (5.5 = centred in the cable
 * station's slot). Mirroring him does not change his box.
 */
export async function buddySlot(page: Page, scale = 3): Promise<number> {
  const [body, world] = await Promise.all([buddy(page).boundingBox(), page.locator(".room-world").boundingBox()]);
  return (body!.x + body!.width / 2 - world!.x) / (SLOT_ART_WIDTH * scale);
}

/** The camera offset (CSS px) the room is drawn at. */
export const cameraOffset = (page: Page) =>
  page.locator(".room-world").evaluate((el) => 0 - new DOMMatrixReadOnly(getComputedStyle(el).transform).m41);

/** Waits for Buddy to finish a tap-to-walk (the room drops its walk target). */
export async function waitForArrival(page: Page) {
  await expect(room(page)).not.toHaveAttribute("data-walk-target");
}

/**
 * Logs, in the page, each click and each change of the room's walk target with its
 * `performance.now()` time ("" when Buddy arrives).
 */
export async function recordWalks(page: Page) {
  await page.evaluate(() => {
    const viewport = document.querySelector(".room-viewport")!;
    const log: [number, string][] = [];
    (window as unknown as { walkLog: typeof log }).walkLog = log;
    new MutationObserver(() => log.push([performance.now(), viewport.getAttribute("data-walk-target") ?? ""])).observe(
      viewport,
      { attributeFilter: ["data-walk-target"] },
    );
    document.addEventListener("click", () => log.push([performance.now(), "click"]), true);
  });
}
export const walkLog = (page: Page) =>
  page.evaluate(() => (window as unknown as { walkLog: [number, string][] }).walkLog);

/** A real touch drag (pointer type "touch") from one point to another, held for `holdMs`. */
export async function touchDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  holdMs: number,
) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [to] });
  await page.waitForTimeout(holdMs);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

/** The Joystick's centre in the viewport. */
export async function joystickCentre(page: Page) {
  const box = (await joystick(page).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The width of one frame of Buddy's idle strip, set for his scale. */
export const buddyFrame = (page: Page) =>
  page
    .getByRole("img", { name: ui["buddy.a11y.happy"], exact: true })
    .locator(".buddy-idle")
    .evaluate((el) => getComputedStyle(el).getPropertyValue("--buddy-frame").trim());

export async function waitForAppStart(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-app-started", "true");
}

/** Waits until the service worker has installed (precache done) and controls the page. */
export async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise((resolve) =>
      navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }),
    );
  });
}

/** Fresh install → Hjem → START ØKT → the Gym Room. */
export async function startSession(page: Page) {
  await page.goto("/");
  await waitForAppStart(page);
  await expect(page.getByText(NEXT_A, { exact: true })).toBeVisible();
  await startButton(page).click();
  await expect(page).toHaveURL(/\/rom$/);
  await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
}

/** Whether the page can scroll sideways (robust under CSS zoom). */
export const scrollsSideways = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(10_000, window.scrollY);
    const x = window.scrollX;
    window.scrollTo(0, window.scrollY);
    return x > 0;
  });

/** The Exercise ids of Helkropp A, in Workout order (each planned for 3 Sets). */
export const EXERCISES_A = [
  "exercise.bench-press-barbell",
  "exercise.squat-barbell",
  "exercise.shoulder-press-barbell",
  "exercise.biceps-curl-dumbbell",
  "exercise.lat-pulldown-machine",
  "exercise.triceps-pushdown-cable",
] as const;

/** The open Session's id (its `SessionStarted` event). */
export const openSessionId = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const request = idb.transaction("events", "readonly").objectStore("events").getAll();
          request.onsuccess = () => {
            idb.close();
            const started = (request.result as { id: string; type: string }[]).filter(
              (e) => e.type === "SessionStarted",
            );
            resolve(started.at(-1)!.id);
          };
          request.onerror = () => reject(request.error);
        };
      }),
  );

/**
 * Writes Sets of the open Session straight to IndexedDB (faster than logging 18 by hand), in
 * the order given: each `[exerciseId, count]` adds that many Sets, the last one the newest
 * (UUIDv7-like ids sort by it). The room reads them after a reload.
 */
export async function seedSets(page: Page, entries: readonly (readonly [string, number])[]) {
  const sessionId = await openSessionId(page);
  await page.evaluate(
    ({ sessionId, entries }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("sets", "readwrite");
          const store = tx.objectStore("sets");
          const start = Date.now();
          let k = 0;
          for (const [exerciseId, count] of entries) {
            for (let n = 0; n < count; n++, k++) {
              const ms = start + k;
              const hex = ms.toString(16).padStart(12, "0");
              const tail = k.toString(16).padStart(12, "0");
              const at = new Date(ms).toISOString();
              store.add({
                id: `${hex.slice(0, 8)}-${hex.slice(8)}-7000-8000-${tail}`,
                sessionId,
                exerciseId,
                weightKg: 20,
                reps: 10,
                loggedAt: at,
                updatedAt: at,
                deviceId: "e2e",
                deletedAt: null,
                schemaVersion: 1,
              });
            }
          }
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { sessionId, entries },
  );
}
