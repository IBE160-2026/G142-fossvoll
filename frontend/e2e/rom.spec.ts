import buddyJson from "../../content/buddy.nb.json" with { type: "json" };
import { expect, type Page } from "@playwright/test";
import { setDeviceSettingRaw } from "./account-flows";
import { test } from "./fixtures";
import {
  backButton,
  buddy,
  buddyFrame,
  buddySlot,
  cameraOffset,
  choiceBox,
  dialog,
  edgeChip,
  floorPoint,
  garderobe,
  joystick,
  joystickDrag,
  NEXT_A,
  PROGRESS_1,
  recordWalks,
  room,
  scrollsSideways,
  slotPx,
  startButton,
  startSession,
  tag,
  TAGS_A,
  waitForAppStart,
  waitForArrival,
  waitForServiceWorker,
  walkLog,
} from "./room";
import { axeViolations, ROOM_VIEW, smallControls, ui } from "./views";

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
    await expect(main.locator(".station-tag-badge[data-state=next]")).toHaveText("1");
    // Only the shared Knebøystativ has the second tag edge.
    await expect(main.locator("[data-shared] .station-tag-shared")).toHaveCount(1);
    await expect(main.locator(".station-tag-slot").nth(1).locator(".station-tag-shared")).toHaveCount(1);
    await expect(garderobe(page)).toHaveCount(1);
    // The bench and the rack in view; the dumbbell rack, lat and cable stations past the end.
    await expect(edgeChip(page)).toHaveText("3 til");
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
    // Buddy's zero-Set line: the Speech box text and the one status message.
    const zeroLine = buddyJson.lines.find((l) => l.category === "zero-set")!.textNoName!;
    await expect(page.getByText(zeroLine, { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(zeroLine);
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

  test("the Garderobe: Buddy walks there, its box asks; Esc keeps the Session and him on the rug", async ({
    page,
  }) => {
    await startSession(page);
    // At 375 px the Garderobe is past the edge: focus pans to it; Enter walks Buddy there.
    await garderobe(page).focus();
    await expect(garderobe(page)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(room(page)).toHaveAttribute("data-walk-target", "garderobe");
    await expect(page.locator(".walk-path")).toHaveAttribute("aria-hidden", "true");
    // On arrival, on the Garderobe's rug: its box "Avslutt økta" takes focus; Enter asks.
    await expect(choiceBox(page, ui["rom.choose.finish"])).toBeFocused();
    await expect(room(page)).not.toHaveAttribute("data-walk-target");
    await expect(page.locator(".walk-path")).toHaveCount(0);
    expect(await buddySlot(page)).toBeCloseTo(6.5);
    await expect(dialog(page)).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/rom$/);
    expect(await buddySlot(page)).toBeCloseTo(6.5);
    expect((await readSessionEvents(page)).events).toHaveLength(1);
  });

  test("the Edge chip walks Buddy past the edge; every station and the Garderobe can be reached", async ({
    page,
  }) => {
    await startSession(page);
    expect(await cameraOffset(page)).toBe(0);
    // "3 til ▶": the dumbbell rack is the first station past the right edge.
    await page.locator(".edge-chip-end").click();
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(3.5);
    // The camera followed him: centred on the dumbbell rack.
    // The camera settles with a short pan after Buddy arrives: wait for it, never read it mid-move.
    await expect.poll(() => cameraOffset(page)).toBe(Math.round(slotPx(3.5) - 375 / 2));
    // The bench behind, the cable station ahead; the rack and lat station in view.
    await expect(page.locator(".edge-chip-end")).toHaveText("1 til");
    await expect(page.locator(".edge-chip-start")).toHaveText("1 til");
    await expect(edgeChip(page).first()).toHaveAttribute("aria-hidden", "true");

    // Then the cable station, and its tag is in view.
    await page.locator(".edge-chip-end").click();
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(5.5);
    await expect(tag(page, TAGS_A[4])).toBeInViewport({ ratio: 1 });
    // Centred on the cable station the lat one is still in view: 4 Exercises are behind.
    await expect(page.locator(".edge-chip-start")).toHaveText("4 til");
    await expect(page.locator(".edge-chip-end")).toHaveCount(0);

    // A tap on the Garderobe's slot (its art, in view) walks there; its box asks.
    await page.locator(".room-slot-hit").last().click();
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(6.5);
    await choiceBox(page, ui["rom.choose.finish"]).click();
    await expect(dialog(page)).toBeVisible();
    await page.getByRole("button", { name: ui["rom.finish-empty.continue"] }).click();
    await expect(dialog(page)).toBeHidden();

    // "◀ 4 til" walks back to the dumbbell rack, the nearest not-done station past the start edge.
    await expect(page.locator(".edge-chip-start")).toHaveText("4 til");
    await page.locator(".edge-chip-start").click();
    await expect(buddy(page)).toHaveAttribute("data-facing", "left");
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(3.5);
    expect(await scrollsSideways(page)).toBe(false);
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

    // At the far end: the Edge chip points back ("◀ 4 til"); the end fade and chip are gone.
    await expect(page.locator(".edge-chip-start")).toHaveText("4 til");
    await expect(page.locator(".edge-chip-end")).toHaveCount(0);
    await expect(page.locator(".room-edge-fade-start")).toHaveCount(1);
    expect(await scrollsSideways(page)).toBe(false);

    // Back to the first tag: the camera pans back; Enter walks Buddy there, and on arrival
    // its box takes focus (it opens the Logging sheet).
    await tag(page, TAGS_A[0]).focus();
    await expect(tag(page, TAGS_A[0])).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(1.5);
    await expect(choiceBox(page, "Benkpress")).toBeFocused();
    // Centred on Buddy at the bench: the rack is in view too, 3 Exercises are past the end.
    await expect(page.locator(".edge-chip-end")).toHaveText("3 til");
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/rom$/);
  });

  test("reduced motion: the camera pan is instant; a walk is an instant move", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    const world = page.locator(".room-world");
    expect(await world.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    await garderobe(page).focus();
    await expect(garderobe(page)).toBeInViewport({ ratio: 1 });

    // Enter on the lat tag: Buddy is there at once, the camera cut to him, no path drawn.
    await tag(page, TAGS_A[3]).focus();
    await recordWalks(page);
    await page.keyboard.press("Enter");
    expect(await buddySlot(page)).toBeCloseTo(4.5);
    await expect.poll(() => cameraOffset(page)).toBe(Math.round(slotPx(4.5) - 375 / 2));
    await expect(page.locator(".walk-path")).toHaveCount(0);
    expect((await walkLog(page)).filter(([, what]) => what !== "click")).toEqual([]);
    await expect(buddy(page)).not.toHaveAttribute("data-facing");
    await expect(buddy(page).locator(".buddy-walk")).toHaveCount(0);
    await expect(buddy(page).locator(".buddy-idle")).toHaveCount(1);

    // The Garderobe: placed on the rug; its box asks.
    await garderobe(page).focus();
    await page.keyboard.press("Enter");
    expect(await buddySlot(page)).toBeCloseTo(6.5);
    await expect(choiceBox(page, ui["rom.choose.finish"])).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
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

test("at 1280 px the room sits beside the docked 360 px panel; the camera shows the rest", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await startSession(page);
  await expect(page.locator(".station-tag")).toHaveCount(5);
  // The 984 px room in a 920 px view: every station in view, only the Garderobe's end clipped.
  expect(await room(page).evaluate((el) => el.clientWidth)).toBe(1280 - 360);
  for (const name of TAGS_A) await expect(tag(page, name)).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".edge-chip")).toHaveCount(0);
  // A mouse only: no Joystick. A click on a tag focuses it and walks Buddy there.
  await expect(joystick(page)).toHaveCount(0);
  await tag(page, TAGS_A[3]).click();
  await waitForArrival(page);
  expect(await buddySlot(page)).toBeCloseTo(4.5);
  await expect(page).toHaveURL(/\/rom$/);
  // Focus moves on to the docked sheet's title.
  await expect(page.getByRole("heading", { level: 2, name: "Nedtrekk" })).toBeFocused();
  // Keyboard focus on the Garderobe pans the camera to the far end.
  await garderobe(page).focus();
  await expect(garderobe(page)).toBeInViewport({ ratio: 1 });
  await expect.poll(() => cameraOffset(page)).toBe(984 - 920);
  expect(await axeViolations(page)).toEqual([]);
});

test.describe("click-to-walk at 1280 px", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("walks right, then left mirrored, each within 1.3 s along a drawn path", async ({ page }) => {
    await startSession(page);
    await recordWalks(page);

    // Door → Nedtrekk (4 slots, 0.8 s): facing right, walk pose, path and brackets.
    await tag(page, TAGS_A[3]).click();
    await expect(room(page)).toHaveAttribute("data-walk-target", "station-3");
    await expect(buddy(page).locator(".buddy-walk")).toHaveCount(1);
    await expect(buddy(page)).not.toHaveAttribute("data-facing");
    const path = page.locator(".walk-path");
    await expect(path).toHaveAttribute("aria-hidden", "true");
    await expect(path.locator(".walk-path-target")).toHaveCount(1);
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(4.5);
    await expect(path).toHaveCount(0);
    await expect(buddy(page).locator(".buddy-idle")).toHaveCount(1);

    // Lat → rack: mirrored while he walks left, the walk cycle running.
    await tag(page, TAGS_A[1]).click();
    await expect(buddy(page)).toHaveAttribute("data-facing", "left");
    await expect(buddy(page).locator(".buddy-walk")).toHaveCount(1);
    expect(await buddy(page).locator(".buddy-walk").evaluate((el) => getComputedStyle(el).animationName)).toBe(
      "buddy-walk",
    );
    expect(await buddy(page).evaluate((el) => getComputedStyle(el).transform)).toBe("matrix(-1, 0, 0, 1, 0, 0)");
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(2.5);

    // Each walk took at most 1.3 s from its click to its arrival.
    const log = await walkLog(page);
    const clicks = log.filter(([, what]) => what === "click").map(([t]) => t);
    const arrivals = log.filter(([, what]) => what === "").map(([t]) => t);
    expect(clicks).toHaveLength(2);
    expect(arrivals).toHaveLength(2);
    for (const [i, click] of clicks.entries()) expect(arrivals[i] - click).toBeLessThanOrEqual(1300);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("a new target mid-walk retargets within 100 ms; one arrival, at the new target", async ({ page }) => {
    await startSession(page);
    // At the dumbbell rack the camera shows the bench and the lat station both.
    await tag(page, TAGS_A[2]).click();
    await waitForArrival(page);

    await recordWalks(page);
    await tag(page, TAGS_A[0]).click();
    await tag(page, TAGS_A[3]).click();
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(4.5);

    const log = await walkLog(page);
    const second = log.filter(([, what]) => what === "click")[1][0];
    const retarget = log.find(([, what]) => what === "station-3")![0];
    expect(log.filter(([, what]) => what === "station-0")).toHaveLength(1);
    expect(retarget - second).toBeGreaterThanOrEqual(0);
    expect(retarget - second).toBeLessThan(100);
    // One arrival only: the walk to the bench never arrived.
    expect(log.filter(([, what]) => what === "")).toHaveLength(1);
  });

  test("a click on a station's art walks there; the door slot and the floor do nothing", async ({ page }) => {
    await startSession(page);
    const world = (await page.locator(".room-world").boundingBox())!;
    await recordWalks(page);
    // The door slot, and the floor under the front row.
    await page.mouse.click(world.x + slotPx(0.5), world.y + 40 * 3);
    await page.mouse.click(world.x + slotPx(2), world.y + 170 * 3);
    await page.waitForTimeout(200);
    expect((await walkLog(page)).filter(([, what]) => what !== "click")).toEqual([]);
    expect(await buddySlot(page)).toBeCloseTo(0.5);

    // The dumbbell rack (slot 3, on the back row), on its art.
    await page.mouse.click(world.x + slotPx(3.5), world.y + 40 * 3);
    await expect(room(page)).toHaveAttribute("data-walk-target", "station-2");
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(3.5);
  });
});

test.describe("the Joystick on a 375 × 812 touch screen", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("comes up under a finger held on the floor, hidden from assistive tech; a drag right moves Buddy and the camera", async ({
    page,
  }) => {
    await startSession(page);
    // No Joystick until a finger holds the floor.
    await expect(joystick(page)).toHaveCount(0);
    const finger = await floorPoint(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    const stick = joystick(page);
    await expect(stick).toBeVisible();
    await expect(stick).toHaveAttribute("aria-hidden", "true");
    expect(await stick.evaluate((el) => (el as HTMLElement).tabIndex)).toBe(-1);
    // 128 px (4×), centred on the finger.
    const box = (await stick.boundingBox())!;
    expect([box.width, box.height]).toEqual([128, 128]);
    expect(Math.abs(box.x + 64 - finger.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(box.y + 64 - finger.y)).toBeLessThanOrEqual(1);
    expect(await axeViolations(page)).toEqual([]);

    // Drag right for a moment: Buddy walks right and the camera follows him.
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: finger.x + 60, y: finger.y }] });
    await page.waitForTimeout(900);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    await expect(joystick(page)).toHaveCount(0);
    const slot = await buddySlot(page);
    expect(slot).toBeGreaterThan(1);
    expect(slot).toBeLessThan(6);
    expect(await cameraOffset(page)).toBeGreaterThan(0);
    await expect(buddy(page).locator(".buddy-idle")).toHaveCount(1);
    // Released, he stays where he is (no snapping).
    await page.waitForTimeout(300);
    expect(await buddySlot(page)).toBeCloseTo(slot, 5);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("a quick tap on the floor is no Joystick and no walk", async ({ page }) => {
    await startSession(page);
    await page.touchscreen.tap((await floorPoint(page)).x, (await floorPoint(page)).y);
    await page.waitForTimeout(300);
    await expect(joystick(page)).toHaveCount(0);
    await expect(room(page)).not.toHaveAttribute("data-walk-target");
    expect(await buddySlot(page)).toBeCloseTo(0.5);
  });

  test("a finger held on a tag is no Joystick: the tag walks Buddy there", async ({ page }) => {
    await startSession(page);
    const box = (await tag(page, TAGS_A[0]).boundingBox())!;
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
    await page.waitForTimeout(300);
    await expect(joystick(page)).toHaveCount(0);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(1.5);
  });

  test("taking the Joystick cancels a tap-to-walk and removes its path", async ({ page }) => {
    await startSession(page);
    await garderobe(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".walk-path")).toHaveCount(1);
    await joystickDrag(page, 0, 0, 50);
    await expect(page.locator(".walk-path")).toHaveCount(0);
    await expect(room(page)).not.toHaveAttribute("data-walk-target");
    // He stopped short of the Garderobe, and nothing asks.
    const slot = await buddySlot(page);
    expect(slot).toBeLessThan(6.5);
    await page.waitForTimeout(1400);
    expect(await buddySlot(page)).toBeCloseTo(slot, 5);
    await expect(dialog(page)).toBeHidden();
    await expect(choiceBox(page, ui["rom.choose.finish"])).toHaveCount(0);
  });

  test("a drag up lifts Buddy at most 8 art px above the back row", async ({ page }) => {
    await startSession(page);
    const before = (await buddy(page).boundingBox())!;
    await joystickDrag(page, 0, -60, 400);
    const after = (await buddy(page).boundingBox())!;
    expect(after.y - before.y).toBe(-8 * 3);
    expect(after.x).toBe(before.x);
    // Released by the door: no arrival, nothing asks.
    await expect(dialog(page)).toBeHidden();
    await expect(room(page)).not.toHaveAttribute("data-arrived");
  });

  test("a drag down walks Buddy across the whole floor, past the front row; no arrival out there", async ({
    page,
  }) => {
    await startSession(page);
    const before = (await buddy(page).boundingBox())!;
    await joystickDrag(page, 0, 60, 2500);
    const after = (await buddy(page).boundingBox())!;
    // Past the front row's standing row (72 art px further down) to the bottom of the view.
    expect(after.y - before.y).toBeGreaterThan(72 * 3);
    const view = (await room(page).boundingBox())!;
    expect(after.y + after.height).toBeLessThanOrEqual(view.y + view.height);
    await page.waitForTimeout(300);
    await expect(room(page)).not.toHaveAttribute("data-arrived");
    await expect(page.locator(".station-choice")).toHaveCount(0);
  });

  test("the Edge chip is a tap target too", async ({ page }) => {
    await startSession(page);
    await page.locator(".edge-chip-end").tap();
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(3.5);
  });

  test("812 × 375 landscape: a held finger brings the Joystick up; no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 812, height: 375 });
    await startSession(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await floorPoint(page)] });
    await expect(joystick(page)).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
    expect(await axeViolations(page)).toEqual([]);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  });

  test("320 × 640: a held finger brings the Joystick up; axe clean, no small controls, no sideways scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await startSession(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await floorPoint(page)] });
    await expect(joystick(page)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  });

  test("a drag right to the far end arrives at the Garderobe: its box asks", async ({ page }) => {
    await startSession(page);
    // Along the back row (a finger near the top of the floor), to the far end.
    const view = (await room(page).boundingBox())!;
    await joystickDrag(page, 60, 0, 3500, { x: Math.round(view.x + view.width / 2), y: Math.round(view.y + 400) });
    expect(await buddySlot(page)).toBeGreaterThan(6);
    await expect(room(page)).toHaveAttribute("data-arrived", "garderobe");
    await choiceBox(page, ui["rom.choose.finish"]).tap();
    await expect(dialog(page)).toBeVisible();
  });

  test("a drag left mirrors Buddy", async ({ page }) => {
    await startSession(page);
    await page.locator(".edge-chip-end").tap();
    await waitForArrival(page);
    await expect(buddy(page)).not.toHaveAttribute("data-facing");
    await joystickDrag(page, -60, 0, 300);
    await expect(buddy(page)).toHaveAttribute("data-facing", "left");
    expect(await buddySlot(page)).toBeLessThan(3.5);
  });

  test("reduced motion: a held drag moves Buddy in his idle pose, no walk cycle", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    const before = await buddySlot(page);
    const finger = await floorPoint(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: finger.x + 60, y: finger.y }] });
    await page.waitForTimeout(400);
    // Held: moving, yet idle.
    await expect(buddy(page).locator(".buddy-idle")).toHaveCount(1);
    await expect(buddy(page).locator(".buddy-walk")).toHaveCount(0);
    expect(await buddySlot(page)).toBeGreaterThan(before);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  });
});

test.describe("Styrespak on a 375 × 812 touch screen", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  const holdAt = async (page: Page, fraction: number) => {
    const point = await page.evaluate((f) => {
      const view = document.querySelector(".room-viewport")!.getBoundingClientRect();
      for (let y = view.bottom - 24; y > view.top + 24; y -= 8) {
        const x = view.left + view.width * f;
        const hit = document.elementFromPoint(x, y);
        if (hit && !hit.closest("button, .edge-chip, .room-buddy")) return { x: Math.round(x), y: Math.round(y) };
      }
      throw new Error("No free floor");
    }, fraction);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
    await page.waitForTimeout(400);
    const shown = await joystick(page).count();
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    return shown > 0;
  };

  test("Venstre (the default) starts the Joystick on the left, not on the far right", async ({ page }) => {
    await startSession(page);
    expect(await holdAt(page, 0.1)).toBe(true);
    expect(await holdAt(page, 0.9)).toBe(false);
  });

  test("Høyre starts it on the right, not on the far left", async ({ page }) => {
    await page.goto("/");
    await setDeviceSettingRaw(page, "joystickSide", "right");
    await startSession(page);
    expect(await holdAt(page, 0.9)).toBe(true);
    expect(await holdAt(page, 0.1)).toBe(false);
  });
});

test.describe("no Joystick without a touch screen under 1024 px", () => {
  test.describe("375 × 812 with a mouse only", () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test("shows no Joystick", async ({ page }) => {
      await startSession(page);
      await expect(page.locator(".station-tag")).toHaveCount(5);
      await expect(joystick(page)).toHaveCount(0);
    });
  });

  test.describe("a 1180 × 820 touch screen", () => {
    test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });

    test("shows no Joystick", async ({ page }) => {
      await startSession(page);
      await expect(page.locator(".station-tag")).toHaveCount(5);
      await expect(joystick(page)).toHaveCount(0);
    });
  });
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

  test("rotating to 812 × 375 keeps Buddy at his station, in view", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await startSession(page);
    await page.locator(".edge-chip-end").click();
    await waitForArrival(page);
    await page.locator(".edge-chip-end").click();
    await waitForArrival(page);
    expect(await buddySlot(page)).toBeCloseTo(5.5);
    await page.setViewportSize({ width: 812, height: 375 });
    await expect.poll(() => buddy(page).evaluate((el) => el.getBoundingClientRect().width)).toBe(48);
    expect(await buddySlot(page, 2)).toBeCloseTo(5.5);
    await expect(buddy(page)).toBeInViewport({ ratio: 1 });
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
