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

/** Room slots are 56 art px wide (the door's, the Garderobe's); stations stand 40 art px apart. */
export const SLOT_ART_WIDTH = 56;
/**
 * Helkropp A's spot centres in art px: the door (slot 0), the 5 zig-zag stations (slots 1–5)
 * and the Garderobe (slot 6). A "slot" k + 0.5 is the centre of spot k.
 */
const SPOT_CENTRES_A = [28, 84, 124, 164, 204, 244, 300];

/** A room x (CSS px) as a fractional slot: k + 0.5 at spot k's centre, linear in between. */
export function slotFromPx(px: number, scale = 3): number {
  const x = px / scale;
  const c = SPOT_CENTRES_A;
  if (x <= c[0]) return 0.5 + (x - c[0]) / SLOT_ART_WIDTH;
  for (let k = 0; k < c.length - 1; k++) {
    if (x <= c[k + 1]) return k + 0.5 + (x - c[k]) / (c[k + 1] - c[k]);
  }
  return c.length - 0.5 + (x - c[c.length - 1]) / SLOT_ART_WIDTH;
}

/** A fractional slot's room x in CSS px (the inverse of `slotFromPx`). */
export function slotPx(slot: number, scale = 3): number {
  const c = SPOT_CENTRES_A;
  const k = Math.min(c.length - 2, Math.max(0, Math.floor(slot - 0.5)));
  return (c[k] + (slot - 0.5 - k) * (c[k + 1] - c[k])) * scale;
}

/**
 * Where Buddy's centre is, as a fractional slot from the room's start (5.5 = centred on the
 * cable station). Mirroring him does not change his box. Both boxes are read in one
 * synchronous snapshot: the camera pans the room for 0.3 s after a resize, so two separate
 * reads could straddle the pan and disagree.
 */
export async function buddySlot(page: Page, scale = 3): Promise<number> {
  const px = await buddy(page).evaluate((el) => {
    const body = el.getBoundingClientRect();
    const world = document.querySelector(".room-world")!.getBoundingClientRect();
    return body.x + body.width / 2 - world.x;
  });
  return slotFromPx(px, scale);
}

/** A box offered on a phone's arrival at a station ("Logg Benkpress"), done or not. */
export const choiceBox = (page: Page, exercise: string) =>
  page.locator(".station-choice").filter({ hasText: new RegExp(`^${exercise}$`, "i") });

/**
 * On a phone, Buddy's arrival shows a box per Exercise: tap the one for `exercise` to open
 * its sheet. Does nothing where no boxes show (the docked panel opens on arrival).
 */
export async function openExercise(page: Page, exercise: string) {
  if ((await page.locator(".station-choice").count()) === 0) return;
  await choiceBox(page, exercise).click();
}

/** The Exercise a tag's accessible name shows ("Knebøy, øvelse 2 av 6. …" → "Knebøy"). */
export const tagExercise = (tagName: string) => tagName.split(",")[0];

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

/**
 * A spot on the room's floor, in the viewport: the lowest one near the middle where nothing
 * a finger could press (a tag, a box, an Edge chip) or Buddy is under it.
 */
export async function floorPoint(page: Page) {
  return page.evaluate(() => {
    const view = document.querySelector(".room-viewport")!.getBoundingClientRect();
    for (let y = view.bottom - 24; y > view.top + 24; y -= 8) {
      for (const fx of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const x = view.left + view.width * fx;
        const hit = document.elementFromPoint(x, y);
        if (hit && !hit.closest("button, .edge-chip, .room-buddy")) return { x: Math.round(x), y: Math.round(y) };
      }
    }
    throw new Error("No free floor in the room view");
  });
}

/** A finger held on the floor (the floating Joystick comes up), dragged by (dx, dy) for `holdMs`. */
export async function joystickDrag(page: Page, dx: number, dy: number, holdMs: number, from?: { x: number; y: number }) {
  const start = from ?? (await floorPoint(page));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
  await page.waitForTimeout(250);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: start.x + dx, y: start.y + dy }] });
  await page.waitForTimeout(holdMs);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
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

// ---------- Story 1.9: XP bar and Mini-map ----------

/** The room header's Session XP bar. */
export const xpBar = (page: Page) => page.getByRole("progressbar", { name: ui["xp.bar.label"], exact: true });
/** "120 av 320 XP". */
export const xpText = (xp: number, total = 320) =>
  ui["xp.bar.valuetext.session"].replace("{xp}", String(xp)).replace("{total}", String(total));
/** The Mini-map square (its 44 px target) of Exercise `n` (1-based Workout number). */
export const miniMapSquare = (page: Page, n: number) => page.locator(`.mini-map-cell[data-number="${n}"]`);
/** The "+15 XP" pops over Buddy. */
export const xpPops = (page: Page) => page.locator(".xp-pop");

/**
 * Adds Exercises to the open Session's snapshot (its `SessionStarted` event) straight in
 * IndexedDB; the room reads them after a reload.
 */
export async function appendSnapshotExercises(
  page: Page,
  extra: readonly { exerciseId: string; plannedSets: number; equipmentId: string }[],
) {
  const sessionId = await openSessionId(page);
  await page.evaluate(
    ({ sessionId, extra }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("events", "readwrite");
          const store = tx.objectStore("events");
          const request = store.getAll();
          request.onsuccess = () => {
            const started = (request.result as { id: string; type: string; data: { exercises: unknown[] } }[]).find(
              (e) => e.type === "SessionStarted" && e.id === sessionId,
            )!;
            started.data.exercises.push(...extra);
            store.put(started);
          };
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { sessionId, extra },
  );
}
