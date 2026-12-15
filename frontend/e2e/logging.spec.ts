import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import content from "../../content/buddy.nb.json" with { type: "json" };
import {
  buddy,
  buddySlot,
  choiceBox,
  openExercise,
  room,
  scrollsSideways,
  startButton,
  startSession,
  tag,
  tagExercise,
  TAGS_A,
  waitForAppStart,
  waitForArrival,
  waitForServiceWorker,
} from "./room";
import { axeViolations, smallControls, ui } from "./views";

const line = (category: string) => content.lines.find((l) => l.category === category)!.text;
const FIRST_TIME = line("first-time");
const SAVE_FAILED = line("save-failed");
const REST = line("rest");

const sheet = (page: Page, exercise: string) => page.getByRole("region", { name: exercise, exact: true });
const title = (page: Page, exercise: string) => page.getByRole("heading", { level: 2, name: exercise, exact: true });
const logButton = (page: Page) => page.getByRole("button", { name: ui["logging.log"], exact: true });
const kg = (page: Page) => page.getByRole("spinbutton", { name: ui["stepper.kg.label"], exact: true });
const reps = (page: Page) => page.getByRole("spinbutton", { name: ui["stepper.reps.label"], exact: true });
const toast = (page: Page) => page.locator(".toast", { hasText: /^Sett \d+ logget/ });
const pips = (page: Page) =>
  page.getByRole("list", { name: ui["logging.pips.label"], exact: true }).getByRole("listitem");

/** Walks Buddy to a station by its tag (focused first, so the camera shows it) and waits for him. */
async function walkTo(page: Page, tagName: string) {
  await tag(page, tagName).focus();
  // Enter, not a tap: with the Mini-map row in the header, a front-row tag can sit under the
  // open sheet on a 375 × 812 phone.
  await page.keyboard.press("Enter");
  await waitForArrival(page);
  // On a phone, the arrival's box opens the sheet.
  await openExercise(page, tagExercise(tagName));
}

/** Records, in the page, every message the status region announces. */
async function recordStatus(page: Page) {
  await page.evaluate(() => {
    const region = document.querySelector('[role="status"]')!;
    const log: string[] = [];
    (window as unknown as { statusLog: string[] }).statusLog = log;
    new MutationObserver(() => {
      const text = region.textContent?.trim();
      if (text) log.push(text);
    }).observe(region, { childList: true, characterData: true, subtree: true });
  });
}
const statusLog = (page: Page) => page.evaluate(() => (window as unknown as { statusLog: string[] }).statusLog);

/** Every row of an IndexedDB store. */
const readStore = (page: Page, store: string) =>
  page.evaluate(
    (name) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const request = idb.transaction(name, "readonly").objectStore(name).getAll();
          request.onsuccess = () => {
            idb.close();
            resolve(request.result);
          };
          request.onerror = () => reject(request.error);
        };
      }),
    store,
  );

/** Types a Set's values and taps LOGG SETT. */
async function logValues(page: Page, weight: string, count: string) {
  await kg(page).fill(weight);
  await reps(page).fill(count);
  await logButton(page).click();
}

test.describe("the Logging sheet on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("first time: the arrival's box opens it with focus on its title, at 10 reps and 0 kg", async ({ page }) => {
    await startSession(page);
    // At the door there is no sheet.
    await expect(logButton(page)).toHaveCount(0);
    await tag(page, TAGS_A[0]).focus();
    await tag(page, TAGS_A[0]).click();
    await waitForArrival(page);
    // Arriving shows a box (focused), never the sheet itself.
    await expect(logButton(page)).toHaveCount(0);
    await expect(choiceBox(page, "Benkpress")).toBeFocused();
    await expect(choiceBox(page, "Benkpress")).toHaveAccessibleName(ui["rom.choose"].replace("{exercise}", "Benkpress"));
    await choiceBox(page, "Benkpress").click();

    await expect(title(page, "Benkpress")).toBeFocused();
    const bench = sheet(page, "Benkpress");
    await expect(bench.getByText("Sett 1 av 3", { exact: true })).toBeVisible();
    await expect(pips(page)).toHaveText(["Sett 1, nå", "Sett 2", "Sett 3"]);
    await expect(kg(page)).toHaveValue("0");
    await expect(kg(page)).toHaveAttribute("aria-valuetext", "0 kilo");
    await expect(reps(page)).toHaveValue("10");
    await expect(reps(page)).toHaveAttribute("aria-valuetext", "10 reps");
    await expect(kg(page)).toHaveAttribute("inputmode", "decimal");
    // Buddy's first-time hint takes the caption strip's first line.
    await expect(bench.getByText(FIRST_TIME, { exact: true })).toBeVisible();
    await expect(bench.getByText(ui["logging.caption.ready"], { exact: true })).toHaveCount(0);
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    // It slides up under the room.
    expect(await bench.evaluate((el) => getComputedStyle(el).animationName)).toBe("logging-sheet-up");

    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("reduced motion: no slide; a walk to another station collapses it at once, its box reopens it", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    await tag(page, TAGS_A[0]).focus();
    await page.keyboard.press("Enter");
    await expect(choiceBox(page, "Benkpress")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(title(page, "Benkpress")).toBeFocused();
    expect(await sheet(page, "Benkpress").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await tag(page, TAGS_A[1]).focus();
    await page.keyboard.press("Enter");
    await expect(sheet(page, "Benkpress")).toHaveCount(0);
    await expect(choiceBox(page, "Knebøy")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(title(page, "Knebøy")).toBeFocused();
    await expect(page.getByText("Sett 1 av 3", { exact: true })).toBeVisible();
  });

  test("one tap logs a Set: Toast, one status message, the next Set prefilled, rest", async ({ page }) => {
    // Stamp each commit of a write transaction over `sets`, and the Toast's insertion.
    await page.addInitScript(() => {
      const w = window as unknown as { setCommits: number[]; toastAt?: number };
      w.setCommits = [];
      const transaction = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (
        this: IDBDatabase,
        ...args: Parameters<IDBDatabase["transaction"]>
      ): IDBTransaction {
        const tx = transaction.apply(this, args);
        const names = typeof args[0] === "string" ? [args[0]] : [...args[0]];
        if (args[1] === "readwrite" && names.includes("sets")) {
          tx.addEventListener("complete", () => w.setCommits.push(performance.now()));
        }
        return tx;
      };
      new MutationObserver(() => {
        if (w.toastAt === undefined && document.querySelector(".toast")?.textContent?.includes("logget")) {
          w.toastAt = performance.now();
        }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    await startSession(page);
    const sessionId = (await readStore(page, "events")).find((e) => e.type === "SessionStarted")!.id;
    await walkTo(page, TAGS_A[0]);
    await kg(page).fill("60");
    await reps(page).fill("8");
    await recordStatus(page);

    await logButton(page).click();
    await expect(toast(page)).toHaveText("Sett 1 logget · 60 kg × 8");
    // Acknowledged within 150 ms of the commit.
    const { setCommits, toastAt } = await page.evaluate(() => {
      const w = window as unknown as { setCommits: number[]; toastAt: number };
      return { setCommits: w.setCommits, toastAt: w.toastAt };
    });
    expect(setCommits).toHaveLength(1);
    expect(toastAt - setCommits[0]).toBeGreaterThanOrEqual(0);
    expect(toastAt - setCommits[0]).toBeLessThan(150);

    const bench = sheet(page, "Benkpress");
    await expect(bench.getByText("Sett 2 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    await expect(pips(page)).toHaveText(["Sett 1, 60 kilo, 8 reps, logget", "Sett 2, nå", "Sett 3"]);
    await expect(kg(page)).toHaveValue("60");
    await expect(reps(page)).toHaveValue("8");
    await expect(bench.getByText(REST, { exact: true })).toBeVisible();
    await expect(bench.getByText(/^Pause 0:0\d$/)).toBeVisible();
    await expect(bench.getByText(FIRST_TIME)).toHaveCount(0);
    // Buddy lifts at once (Story 7.6; the full reaction is tested in its own describe below).
    await expect(page.locator(".room-buddy .buddy[data-pose=lift]")).toBeVisible();

    // Exactly one announcement for the Set.
    await page.waitForTimeout(400);
    expect(await statusLog(page)).toEqual(["Sett 1 logget, 60 kilo, 8 reps. Pluss 15 XP."]);

    // IndexedDB: the Set and its outbox entry.
    const sets = await readStore(page, "sets");
    expect(sets).toEqual([
      expect.objectContaining({
        sessionId,
        exerciseId: "exercise.bench-press-barbell",
        weightKg: 60,
        reps: 8,
        deletedAt: null,
        schemaVersion: 1,
      }),
    ]);
    const outbox = (await readStore(page, "outbox")).filter((e) => e.type === "Set");
    expect(outbox).toEqual([expect.objectContaining({ id: sets[0].id, type: "Set" })]);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("a logged Set plays the pip and coin blip and vibrates once, only after a tap", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { oscillators: number; vibrations: unknown[] };
      w.oscillators = 0;
      w.vibrations = [];
      const create = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function (this: AudioContext) {
        w.oscillators += 1;
        return create.call(this);
      };
      Object.defineProperty(Navigator.prototype, "vibrate", {
        value: (pattern: unknown) => w.vibrations.push(pattern),
        configurable: true,
      });
    });
    const counts = () =>
      page.evaluate(() => {
        const w = window as unknown as { oscillators: number; vibrations: unknown[] };
        return { oscillators: w.oscillators, vibrations: w.vibrations.length };
      });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    expect(await counts()).toEqual({ oscillators: 0, vibrations: 0 });

    await logButton(page).click();
    await expect(toast(page)).toHaveText(/^Sett 1 logget/);
    // The pip (1 note), the coin blip (2 notes) and one light tap.
    await expect.poll(() => counts()).toEqual({ oscillators: 3, vibrations: 1 });
  });

  test("on an iPhone (no Vibration API) a logged Set ticks the hidden haptic switch in a short burst", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { ticks: number };
      w.ticks = 0;
      // iPhone Safari: no navigator.vibrate, a touch screen, and `<input switch>` (iOS 17.4+).
      Object.defineProperty(Navigator.prototype, "vibrate", { value: undefined, configurable: true });
      Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 5, configurable: true });
      Object.defineProperty(HTMLInputElement.prototype, "switch", { value: false, configurable: true, writable: true });
      document.addEventListener(
        "click",
        (event) => {
          if ((event.target as HTMLElement | null)?.matches?.("label[aria-hidden]")) w.ticks += 1;
        },
        true,
      );
    });
    const ticks = () => page.evaluate(() => (window as unknown as { ticks: number }).ticks);
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    expect(await ticks()).toBe(0);
    await logButton(page).click();
    await expect(toast(page)).toHaveText(/^Sett 1 logget/);
    // A firm tap is a burst of two ticks on an iPhone.
    await expect.poll(ticks).toBe(2);
  });

  test("a double tap logs two Sets: the Toast says Sett 2", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await recordStatus(page);
    await logButton(page).dblclick();
    await expect(toast(page)).toHaveText("Sett 2 logget · 0 kg × 10");
    await expect.poll(async () => (await readStore(page, "sets")).length).toBe(2);
    await expect(pips(page)).toHaveText([
      "Sett 1, 0 kilo, 10 reps, logget",
      "Sett 2, 0 kilo, 10 reps, logget",
      "Sett 3, nå",
    ]);
    // One announcement per Set; a second commit within the status region's 50 ms settle
    // replaces the first, so the last one always says Sett 2.
    await page.waitForTimeout(400);
    const log = await statusLog(page);
    expect(log.at(-1)).toBe("Sett 2 logget, 0 kilo, 10 reps. Pluss 15 XP.");
    expect(log.length).toBeLessThanOrEqual(2);
  });

  test("an invalid value says Sjekk tallet; LOGG SETT focuses it and logs nothing", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    // Not while typing: clearing a field to type a new number says nothing yet.
    await kg(page).fill("");
    await expect(kg(page)).not.toHaveAttribute("aria-invalid");
    await kg(page).fill("60");
    await reps(page).fill("0");
    await expect(reps(page)).not.toHaveAttribute("aria-invalid");
    await expect(page.getByText(ui["stepper.invalid"])).toHaveCount(0);
    // Leaving the field invalid shows it.
    await kg(page).focus();
    await expect(reps(page)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(ui["stepper.invalid"], { exact: true })).toBeVisible();
    await expect(reps(page)).toHaveAccessibleDescription(ui["stepper.invalid"]);
    await logButton(page).click();
    await expect(reps(page)).toBeFocused();

    // Both invalid: kg first.
    await kg(page).fill("");
    await logButton(page).click();
    await expect(kg(page)).toBeFocused();
    await kg(page).fill("501");
    await expect(kg(page)).toHaveAttribute("aria-invalid", "true");

    await page.waitForTimeout(300);
    await expect(toast(page)).toHaveCount(0);
    expect(await readStore(page, "sets")).toEqual([]);

    // A decimal point is fine and reads with a comma.
    await kg(page).fill("62.5");
    await reps(page).fill("8");
    await expect(kg(page)).toHaveAttribute("aria-valuetext", "62,5 kilo");
    await expect(page.getByText(ui["stepper.invalid"])).toHaveCount(0);
    await logButton(page).click();
    await expect(toast(page)).toHaveText("Sett 1 logget · 62,5 kg × 8");
    await expect(kg(page)).toHaveValue("62,5");
  });

  test("steps: + adds 1 kg on the dumbbell rack and 2,5 on the barbell; arrows step; holding repeats", async ({
    page,
  }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[2]);
    await expect(title(page, "Bicepscurl")).toBeFocused();
    await kg(page).fill("10");
    await page.getByRole("button", { name: ui["stepper.kg.increase"], exact: true }).click();
    await expect(kg(page)).toHaveValue("11");
    await kg(page).press("ArrowUp");
    await expect(kg(page)).toHaveValue("12");
    await kg(page).press("ArrowDown");
    await expect(kg(page)).toHaveValue("11");
    await page.getByRole("button", { name: ui["stepper.reps.decrease"], exact: true }).click();
    await expect(reps(page)).toHaveValue("9");

    await walkTo(page, TAGS_A[0]);
    await expect(title(page, "Benkpress")).toBeFocused();
    await kg(page).fill("10");
    const plus = page.getByRole("button", { name: ui["stepper.kg.increase"], exact: true });
    await plus.click();
    await expect(kg(page)).toHaveValue("12,5");
    await expect(kg(page)).toHaveAttribute("aria-valuenow", "12.5");
    await expect(kg(page)).toHaveAttribute("aria-valuetext", "12,5 kilo");
    // − never goes below 0.
    await kg(page).fill("1");
    await page.getByRole("button", { name: ui["stepper.kg.decrease"], exact: true }).click();
    await expect(kg(page)).toHaveValue("0");

    // Held for 750 ms: repeats from 400 ms, every 100 ms (4 steps, give or take one).
    const box = (await plus.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(750);
    await page.mouse.up();
    const held = Number((await kg(page).inputValue()).replace(",", "."));
    expect(held).toBeGreaterThanOrEqual(3 * 2.5);
    expect(held).toBeLessThanOrEqual(5 * 2.5);
    // The release after a hold is not one more step.
    await page.waitForTimeout(200);
    expect(Number((await kg(page).inputValue()).replace(",", "."))).toBe(held);
  });

  test("over plan: a 4th Set is saved as Sett 4 av 3 and gets its own done pip, with no now pip", async ({
    page,
  }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    for (let n = 1; n <= 3; n++) {
      await logButton(page).click();
      await expect(toast(page)).toHaveText(`Sett ${n} logget · 0 kg × 10`);
    }
    await expect(page.getByText("Sett 4 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    const logged = (n: number) => `Sett ${n}, 0 kilo, 10 reps, logget`;
    await expect(pips(page)).toHaveText([logged(1), logged(2), logged(3)]);
    await logButton(page).click();
    await expect(toast(page)).toHaveText("Sett 4 logget · 0 kg × 10");
    await expect.poll(async () => (await readStore(page, "sets")).length).toBe(4);
    await expect(pips(page)).toHaveText([logged(1), logged(2), logged(3), logged(4)]);
    await expect(page.getByText("Sett 5 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    await expect(page.locator('.set-pip[data-state="now"]')).toHaveCount(0);
  });

  test("walking away collapses the sheet and focuses the destination; its box opens it there", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await expect(title(page, "Benkpress")).toBeFocused();
    await logButton(page).click();
    await expect(toast(page)).toBeVisible();

    await tag(page, TAGS_A[3]).focus();
    await expect(sheet(page, "Benkpress")).toBeVisible();
    // The focused front-row tag shows fully above the sheet (the vertical camera moves to it).
    await expect
      .poll(async () => {
        const [t, v] = [(await tag(page, TAGS_A[3]).boundingBox())!, (await room(page).boundingBox())!];
        return t.y >= v.y && t.y + t.height <= v.y + v.height && t.x >= v.x && t.x + t.width <= v.x + v.width;
      })
      .toBe(true);
    await page.keyboard.press("Enter");
    await expect(room(page)).toHaveAttribute("data-walk-target", "station-3");
    await expect(sheet(page, "Benkpress")).toHaveCount(0);
    await expect(tag(page, TAGS_A[3])).toBeFocused();
    await waitForArrival(page);
    await expect(choiceBox(page, "Nedtrekk")).toBeFocused();
    await choiceBox(page, "Nedtrekk").click();
    await expect(title(page, "Nedtrekk")).toBeFocused();
    await expect(sheet(page, "Nedtrekk").getByText("Sett 1 av 3", { exact: true })).toBeVisible();
    // A first Set ever of Nedtrekk: Buddy's hint takes the strip's first line; the rest
    // count-up still runs since the last Set of the Session.
    await expect(sheet(page, "Nedtrekk").getByText(FIRST_TIME, { exact: true })).toBeVisible();
    await expect(sheet(page, "Nedtrekk").getByText(/^Pause \d+:\d\d$/)).toBeVisible();

    // To the Garderobe: the sheet collapses and its button takes focus.
    await page.getByRole("button", { name: ui["rom.garderobe.name"], exact: true }).focus();
    await expect(sheet(page, "Nedtrekk")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(sheet(page, "Nedtrekk")).toHaveCount(0);
    await expect(page.getByRole("button", { name: ui["rom.garderobe.name"], exact: true })).toBeFocused();
    await waitForArrival(page);
    // On a phone the arrival only offers "Avslutt økta" under the Garderobe: no question yet.
    await page.waitForTimeout(200);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(choiceBox(page, ui["rom.choose.finish"])).toBeFocused();
  });

  test("resume: Buddy is back at the station of the newest Set with the sheet open", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[1]);
    await expect(title(page, "Knebøy")).toBeFocused();
    await logValues(page, "80", "5");
    await expect(toast(page)).toHaveText("Sett 1 logget · 80 kg × 5");

    // Leaving the room (here by URL; Back asks to end early) keeps the open Session; START
    // ØKT reopens it with focus on the <h1>.
    await page.goto("/");
    await waitForAppStart(page);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeFocused();
    await expect(sheet(page, "Knebøy").getByText("Sett 2 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    expect(await buddySlot(page)).toBeCloseTo(2.5);
    // The camera starts on him.
    await expect(buddy(page)).toBeInViewport({ ratio: 1 });
    await expect(room(page)).not.toHaveAttribute("data-arrived");

    // A full reload: the same.
    await page.reload();
    await expect(sheet(page, "Knebøy")).toBeVisible();
    await expect(kg(page)).toHaveValue("80");
    await expect(reps(page)).toHaveValue("5");
    expect(await buddySlot(page)).toBeCloseTo(2.5);
    await expect(buddy(page)).toBeInViewport({ ratio: 1 });
    expect(await readStore(page, "sets")).toHaveLength(1);

    // He walks on from there.
    await walkTo(page, TAGS_A[0]);
    expect(await buddySlot(page)).toBeCloseTo(1.5);
    await expect(title(page, "Benkpress")).toBeFocused();
  });

  test("next Session: the prefill comes from the last Session's newest Set", async ({ page }) => {
    await startSession(page);
    const sessionId = (await readStore(page, "events")).find((e) => e.type === "SessionStarted")!.id as string;
    await walkTo(page, TAGS_A[0]);
    await logValues(page, "60", "8");
    await expect(toast(page)).toHaveText("Sett 1 logget · 60 kg × 8");

    // Finish it straight in IndexedDB (finish.spec.ts covers the app's finish): Helkropp B is next.
    await page.evaluate(
      (id) =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onsuccess = () => {
            const tx = open.result.transaction("events", "readwrite");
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
              open.result.close();
              resolve();
            };
            tx.onerror = () => reject(tx.error);
          };
        }),
      sessionId,
    );
    await page.goto("/");
    await waitForAppStart(page);
    await startButton(page).click();
    await expect(page.getByRole("heading", { level: 1, name: "Helkropp B" })).toBeVisible();
    // A new Session starts at the door, with no sheet.
    await expect(logButton(page)).toHaveCount(0);
    await walkTo(page, "Benkpress, øvelse 3 av 6");
    const bench = sheet(page, "Benkpress");
    await expect(bench.getByText("Sett 1 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
    await expect(kg(page)).toHaveValue("60");
    await expect(reps(page)).toHaveValue("8");
    await expect(bench.getByText(FIRST_TIME)).toHaveCount(0);
  });

  test("a failed save retries silently, then Buddy asks; Prøv igjen logs it once", async ({ page }) => {
    // The first three Set writes throw (the tap and its two silent retries).
    await page.addInitScript(() => {
      const add = IDBObjectStore.prototype.add;
      let failures = 3;
      IDBObjectStore.prototype.add = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
        if (this.name === "sets" && failures > 0) {
          failures--;
          throw new DOMException("sets add failed (e2e)", "UnknownError");
        }
        return add.call(this, value, key);
      };
    });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, "60", "8");

    const bench = sheet(page, "Benkpress");
    await expect(page.getByRole("main").getByText(SAVE_FAILED, { exact: true })).toBeVisible();
    await expect(toast(page)).toHaveCount(0);
    await expect(kg(page)).toHaveValue("60");
    await expect(reps(page)).toHaveValue("8");
    await expect(bench.getByText("Sett 1 av 3", { exact: true })).toBeVisible();
    expect(await readStore(page, "sets")).toEqual([]);
    expect((await readStore(page, "outbox")).filter((e) => e.type === "Set")).toEqual([]);

    await page.getByRole("button", { name: ui["logging.retry"], exact: true }).click();
    await expect(toast(page)).toHaveText("Sett 1 logget · 60 kg × 8");
    await expect(page.getByRole("main").getByText(SAVE_FAILED)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await readStore(page, "sets")).toHaveLength(1);
  });

  test("a failed save survives walking away; Prøv igjen there stores it once", async ({ page }) => {
    await page.addInitScript(() => {
      const add = IDBObjectStore.prototype.add;
      let failures = 3;
      IDBObjectStore.prototype.add = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
        if (this.name === "sets" && failures > 0) {
          failures--;
          throw new DOMException("sets add failed (e2e)", "UnknownError");
        }
        return add.call(this, value, key);
      };
    });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, "60", "8");
    await expect(page.getByRole("main").getByText(SAVE_FAILED, { exact: true })).toBeVisible();

    await walkTo(page, TAGS_A[1]);
    await expect(title(page, "Knebøy")).toBeFocused();
    // Buddy still asks, in the room, not in the Knebøy sheet.
    await expect(page.getByRole("main").getByText(SAVE_FAILED, { exact: true })).toBeVisible();
    await expect(sheet(page, "Knebøy").getByText(SAVE_FAILED)).toHaveCount(0);

    await page.getByRole("button", { name: ui["logging.retry"], exact: true }).click();
    await expect(toast(page)).toHaveText("Sett 1 logget · 60 kg × 8");
    await expect(page.getByRole("main").getByText(SAVE_FAILED)).toHaveCount(0);
    await page.waitForTimeout(300);
    const sets = await readStore(page, "sets");
    expect(sets).toEqual([
      expect.objectContaining({ exerciseId: "exercise.bench-press-barbell", weightKg: 60, reps: 8 }),
    ]);
  });

  test("arriving again at the open station keeps what is typed and focuses the title", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await kg(page).fill("70");
    await tag(page, TAGS_A[0]).focus();
    await page.keyboard.press("Enter");
    await expect(title(page, "Benkpress")).toBeFocused();
    await expect(kg(page)).toHaveValue("70");
    await tag(page, TAGS_A[0]).click();
    await expect(title(page, "Benkpress")).toBeFocused();
    await expect(kg(page)).toHaveValue("70");
  });

  test("turning to 812 × 375 docks the open sheet as the 360 px right panel", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await expect(sheet(page, "Benkpress")).toBeVisible();
    await page.setViewportSize({ width: 812, height: 375 });
    await expect
      .poll(async () => {
        const box = (await sheet(page, "Benkpress").boundingBox())!;
        return [box.x, box.width];
      })
      .toEqual([812 - 360, 360]);
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
  });
});

test.describe("the Joystick on a 375 × 812 touch screen", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("its first move collapses the sheet and focuses the tag of the station Buddy left", async ({ page }) => {
    await startSession(page);
    await tag(page, TAGS_A[0]).tap();
    await waitForArrival(page);
    await choiceBox(page, "Benkpress").tap();
    await expect(title(page, "Benkpress")).toBeFocused();
    // No Joystick until a finger holds the floor.
    await expect(page.locator(".joystick")).toHaveCount(0);

    // A finger held on the floor, between the bench and the sheet: the Joystick comes up under it.
    const view = (await room(page).boundingBox())!;
    const finger = { x: view.x + 60, y: view.y + view.height - 30 };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await expect(page.locator(".joystick")).toBeVisible();
    // Straight up: he stays by the bench.
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: finger.x, y: finger.y - 40 }] });
    await expect(sheet(page, "Benkpress")).toHaveCount(0);
    await expect(tag(page, TAGS_A[0])).toBeFocused();
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    // Released by the bench: he arrives there again and its box takes focus; the Joystick goes.
    await expect(choiceBox(page, "Benkpress")).toBeFocused();
    await expect(page.locator(".joystick")).toHaveCount(0);
  });
});

test.describe("docked", () => {
  test("1280 × 800: a 360 px right panel; between stations it points to the NESTE Exercise", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await startSession(page);
    const header = (await page.locator("main header").boundingBox())!;
    const panel = sheet(page, `${ui["logging.docked.next"]} Benkpress`);
    await expect(panel.getByText(ui["logging.docked.go"], { exact: true })).toBeVisible();
    await expect(panel.getByText(ui["logging.docked.next"], { exact: true })).toBeVisible();
    await expect(logButton(page)).toHaveCount(0);
    const box = (await panel.boundingBox())!;
    expect([box.x, box.width]).toEqual([920, 360]);
    expect(box.y).toBeCloseTo(header.y + header.height, 0);
    expect(box.y + box.height).toBeCloseTo(800, 0);
    expect(await panel.evaluate((el) => getComputedStyle(el).boxShadow)).not.toContain("rgba");
    expect(await axeViolations(page)).toEqual([]);

    await walkTo(page, TAGS_A[2]);
    const curl = sheet(page, "Bicepscurl");
    await expect(title(page, "Bicepscurl")).toBeFocused();
    expect((await curl.boundingBox())!.x).toBe(920);
    // kg and reps side by side.
    const [k, r] = [(await kg(page).boundingBox())!, (await reps(page).boundingBox())!];
    expect(k.y).toBe(r.y);
    expect(r.x).toBeGreaterThan(k.x + k.width);
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    await logButton(page).click();
    await expect(toast(page)).toHaveText("Sett 1 logget · 0 kg × 10");
    expect(await axeViolations(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("812 × 375: docked beside the room; LOGG SETT in view", async ({ page }) => {
    await page.setViewportSize({ width: 812, height: 375 });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    const box = (await sheet(page, "Benkpress").boundingBox())!;
    expect([box.x, box.width]).toEqual([812 - 360, 360]);
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    expect(await scrollsSideways(page)).toBe(false);
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("reflow", () => {
  test("320 × 640: LOGG SETT in view, axe clean, no small controls, no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    // Narrower than 360 px: the Steppers stack.
    const [k, r] = [(await kg(page).boundingBox())!, (await reps(page).boundingBox())!];
    expect(r.y).toBeGreaterThan(k.y + k.height);
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("200 % text: LOGG SETT in view, no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 1280 });
    await startSession(page);
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await tag(page, TAGS_A[0]).click();
    await waitForArrival(page);
    await openExercise(page, "Benkpress");
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    expect(await scrollsSideways(page)).toBe(false);
  });
});

test("offline: a Set logged offline is still there after reopening, with Buddy at its station", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await startSession(page);
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await walkTo(page, TAGS_A[2]);
  await logValues(page, "12", "10");
  await expect(toast(page)).toHaveText("Sett 1 logget · 12 kg × 10");

  const response = await page.reload();
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(sheet(page, "Bicepscurl").getByText("Sett 2 av 3 · fylt inn fra sist", { exact: true })).toBeVisible();
  await expect(kg(page)).toHaveValue("12");
  expect(await buddySlot(page)).toBeCloseTo(3.5);
  // At 375 px the dumbbell rack is past the start view: the camera starts on Buddy.
  await expect(buddy(page)).toBeInViewport({ ratio: 1 });
  expect(await readStore(page, "sets")).toEqual([expect.objectContaining({ weightKg: 12, reps: 10 })]);
});

/** Picks the Effort scale in Innstillinger, the way a User does. */
async function chooseScale(page: Page, id: "rpe" | "light-medium-heavy" | "one-to-ten") {
  await page.goto("/buddy/innstillinger");
  await page.getByRole("radio", { name: ui[`innstillinger.effort.${id}`], exact: true }).click();
  await expect(page.getByRole("radio", { name: ui[`innstillinger.effort.${id}`], exact: true })).toHaveAttribute("aria-checked", "true");
}
const effortStepper = (page: Page) => page.getByRole("spinbutton", { name: ui["logging.effort.label"], exact: true });
const storedEfforts = async (page: Page) => (await readStore(page, "sets")).map((s) => s.effort);

test.describe("Innsats in the Logging sheet (Story 5.2) on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("Lett/middels/tung: starts unset, logs unrated in one tap, then a rating, then unset again", async ({ page }) => {
    await chooseScale(page, "light-medium-heavy");
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    const group = page.getByRole("radiogroup", { name: ui["logging.effort.unset"], exact: true });
    await expect(group).toBeVisible();
    await expect(group.getByRole("radio", { checked: true })).toHaveCount(0);
    // LOGG SETT with Innsats unset: one tap.
    await logButton(page).click();
    await expect(toast(page)).toBeVisible();
    expect(await storedEfforts(page)).toEqual([undefined]);

    await page.getByRole("radio", { name: ui["logging.effort.heavy"], exact: true }).click();
    await expect(page.getByRole("radiogroup", { name: ui["logging.effort.label"], exact: true })).toBeVisible();
    await logButton(page).click();
    await expect.poll(async () => (await storedEfforts(page)).length).toBe(2);
    expect(await storedEfforts(page)).toContainEqual({ scale: "light-medium-heavy", value: "heavy" });
    await expect(page.getByRole("radiogroup", { name: ui["logging.effort.unset"], exact: true })).toBeVisible();
  });

  test("RPE: empty with Ikke valgt, + starts at 1, steps by 0.5, bad value blocks the log, resets after a log", async ({ page }) => {
    await chooseScale(page, "rpe");
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await expect(effortStepper(page)).toHaveValue("");
    await expect(effortStepper(page)).toHaveAttribute("placeholder", ui["logging.effort.placeholder"]);
    await page.getByRole("button", { name: ui["logging.effort.increase"], exact: true }).click();
    await expect(effortStepper(page)).toHaveValue("1");
    await page.getByRole("button", { name: ui["logging.effort.increase"], exact: true }).click();
    await expect(effortStepper(page)).toHaveValue("1,5");

    await effortStepper(page).fill("11");
    await logButton(page).click();
    await expect(page.getByText(ui["stepper.invalid"], { exact: true })).toBeVisible();
    await expect(effortStepper(page)).toBeFocused();
    expect(await storedEfforts(page)).toEqual([]);

    await effortStepper(page).fill("8,5");
    await logButton(page).click();
    await expect.poll(async () => (await storedEfforts(page)).length).toBe(1);
    expect(await storedEfforts(page)).toEqual([{ scale: "rpe", value: 8.5 }]);
    await expect(effortStepper(page)).toHaveValue("");
  });

  test("1–10: whole numbers only", async ({ page }) => {
    await chooseScale(page, "one-to-ten");
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await effortStepper(page).fill("7,5");
    await logButton(page).click();
    await expect(page.getByText(ui["stepper.invalid"], { exact: true })).toBeVisible();
    await effortStepper(page).fill("7");
    await logButton(page).click();
    await expect.poll(async () => (await storedEfforts(page)).length).toBe(1);
    expect(await storedEfforts(page)).toEqual([{ scale: "one-to-ten", value: 7 }]);
  });

  test("a Set keeps the scale it was logged with after a switch", async ({ page }) => {
    await chooseScale(page, "rpe");
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await effortStepper(page).fill("9");
    await logButton(page).click();
    await expect.poll(async () => (await storedEfforts(page)).length).toBe(1);
    await chooseScale(page, "one-to-ten");
    expect(await storedEfforts(page)).toEqual([{ scale: "rpe", value: 9 }]);
  });

  for (const scale of ["rpe", "light-medium-heavy"] as const) {
    test(`${scale}: LOGG SETT stays visible at 320 px, no small controls, no axe violations`, async ({ page }) => {
      await chooseScale(page, scale);
      await page.setViewportSize({ width: 320, height: 568 });
      await startSession(page);
      await walkTo(page, TAGS_A[0]);
      await expect(logButton(page)).toBeInViewport({ ratio: 1 });
      expect(await smallControls(page)).toEqual([]);
      expect(await axeViolations(page)).toEqual([]);
      expect(await scrollsSideways(page)).toBe(false);
    });
  }
});

const howToButton = (page: Page, exercise: string) =>
  page.getByRole("button", { name: ui["logging.how-to.open"].replace("{exercise}", exercise), exact: true });

test.describe("How-To in the Logging sheet (Story 5.3) on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("the \"?\" is named for the Exercise, 44 × 44, and never opens on its own", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    const button = howToButton(page, "Benkpress");
    await expect(button).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const box = (await button.boundingBox())!;
    expect(Math.round(box.width)).toBeGreaterThanOrEqual(44);
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(44);
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
  });

  test("the dialog shows name, animation area and disclaimer; focus rules; entered values stay", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await kg(page).fill("62,5");
    await reps(page).fill("7");
    await page.getByRole("radio", { name: ui["logging.effort.heavy"], exact: true }).click();

    await howToButton(page, "Benkpress").click();
    const dialog = page.getByRole("dialog", { name: "Benkpress", exact: true });
    await expect(dialog).toBeVisible();
    // Buddy's animation (Story 5.4), its source and the disclaimer.
    await expect(dialog.getByRole("img", { name: "Buddy viser benkpress", exact: true })).toBeVisible();
    await expect(dialog.getByText(ui["logging.how-to.source"].replace("{name}", "Norsk Helseinformatikk (NHI)"), { exact: true })).toBeVisible();
    await expect(dialog.getByText(ui["logging.how-to.animation"], { exact: true })).toHaveCount(0);
    // Key form notes in NHI's structure.
    await expect(dialog.getByText(ui["logging.how-to.notes.start"], { exact: true })).toBeVisible();
    await expect(dialog.getByText(ui["logging.how-to.notes.execution"], { exact: true })).toBeVisible();
    await expect(dialog.getByRole("listitem").filter({ hasText: "Senk den rolig ned til brystet." })).toBeVisible();
    await expect(dialog.getByText(ui["logging.how-to.disclaimer"], { exact: true })).toBeVisible();
    const close = dialog.getByRole("button", { name: ui["logging.how-to.close"], exact: true });
    await expect(close).toBeFocused();
    // The page behind is inert: Tab never reaches it (focus stays in the dialog or leaves to the browser).
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog"))).toBe(true);
    }
    await close.focus();
    expect(await axeViolations(page)).toEqual([]);

    await close.click();
    await expect(dialog).toHaveCount(0);
    await expect(howToButton(page, "Benkpress")).toBeFocused();
    await expect(kg(page)).toHaveValue("62,5");
    await expect(reps(page)).toHaveValue("7");
    await expect(page.getByRole("radio", { name: ui["logging.effort.heavy"], exact: true })).toHaveAttribute("aria-checked", "true");
    expect(await readStore(page, "sets")).toEqual([]);
  });

  test("the animation loops two stepped frames at 6×; reduced motion keeps the first frame", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await howToButton(page, "Benkpress").click();
    const art = page.getByRole("dialog").getByRole("img", { name: "Buddy viser benkpress", exact: true });
    await expect(art).toBeVisible();
    const box = (await art.boundingBox())!;
    expect(Math.round(box.width)).toBe(240);
    expect(Math.round(box.height)).toBe(192);
    const strip = art.locator("svg");
    expect(await strip.evaluate((el) => getComputedStyle(el).animationName)).toBe("how-to-loop");
    expect(await strip.evaluate((el) => getComputedStyle(el).animationTimingFunction)).toBe("steps(1)");
    expect(await strip.evaluate((el) => getComputedStyle(el).getPropertyValue("--how-to-frame").trim())).toBe("240px");

    // The app follows the system change (it sets html[data-motion]) a moment later.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => strip.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    expect(await strip.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });

  for (const [tagName, exercise, image] of [
    [TAGS_A[1], "Knebøy", "Buddy viser knebøy"],
    [TAGS_A[2], "Bicepscurl", "Buddy viser bicepscurl"],
    [TAGS_A[3], "Nedtrekk", "Buddy viser nedtrekk"],
    [TAGS_A[4], "Triceps pushdown", "Buddy viser triceps pushdown"],
  ] as const) {
    test(`${exercise}: its own animation`, async ({ page }) => {
      await startSession(page);
      await walkTo(page, tagName);
      await howToButton(page, exercise).click();
      await expect(page.getByRole("dialog").getByRole("img", { name: image, exact: true })).toBeVisible();
    });
  }

  test("Esc closes it with focus back on the \"?\"", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await howToButton(page, "Benkpress").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(howToButton(page, "Benkpress")).toBeFocused();
  });

  test("a tap outside closes it", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await howToButton(page, "Benkpress").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.mouse.click(2, 2);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(howToButton(page, "Benkpress")).toBeFocused();
  });

  test("fits 320 px: no small controls, no axe violations, LOGG SETT visible", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    expect(await scrollsSideways(page)).toBe(false);
    // The open dialog with the art and notes fits too: it opens at the top (the art), its
    // content scrolls inside it, and "Lukk" stays in view.
    await howToButton(page, "Benkpress").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: ui["logging.how-to.close"], exact: true })).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("img", { name: "Buddy viser benkpress", exact: true })).toBeInViewport();
    await expect(dialog.getByRole("img", { name: "Buddy viser benkpress", exact: true })).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
    const art = (await dialog.getByRole("img").boundingBox())!;
    const frame = (await dialog.boundingBox())!;
    expect(art.x).toBeGreaterThanOrEqual(frame.x);
    expect(art.x + art.width).toBeLessThanOrEqual(frame.x + frame.width);
    const close = dialog.getByRole("button", { name: ui["logging.how-to.close"], exact: true });
    await close.scrollIntoViewIfNeeded();
    const closeBox = (await close.boundingBox())!;
    expect(closeBox.height).toBeGreaterThanOrEqual(44);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("Skulderpress shows NHI's warning; the notes scroll inside the dialog at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await startSession(page);
    await walkTo(page, TAGS_A[1]);
    await page.getByRole("button", { name: ui["logging.switch"].replace("{exercise}", "Skulderpress"), exact: true }).click();
    await howToButton(page, "Skulderpress").click();
    const dialog = page.getByRole("dialog", { name: "Skulderpress", exact: true });
    await expect(dialog.getByRole("img", { name: "Buddy viser skulderpress", exact: true })).toBeInViewport();
    const warning = dialog.getByText("NB: Krevende øvelse som krever god kontroll.", { exact: true });
    await warning.scrollIntoViewIfNeeded();
    await expect(warning).toBeInViewport();
    await expect(dialog.getByRole("button", { name: ui["logging.how-to.close"], exact: true })).toBeInViewport({ ratio: 1 });
    expect(await axeViolations(page)).toEqual([]);
  });

  test("an Exercise without How-To shows no \"?\" and nothing broken or empty", async ({ page }) => {
    // Utfall med manualer is in the library but not one of the six launch Exercises.
    await page.goto("/plan");
    await page.getByRole("region", { name: "Helkropp A", exact: true }).getByRole("button", { name: ui["plan.add.label"].replace("{workout}", "Helkropp A"), exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: ui["library.add.item"].replace("{exercise}", "Utfall med manualer"), exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: ui["library.close"], exact: true }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("region", { name: "Helkropp A", exact: true })).toContainText("Utfall med manualer");
    await startSession(page);
    // With the seventh Exercise the dumbbell station is shared: Bicepscurl and Utfall.
    await walkTo(page, "Bicepscurl, øvelse 4 av 7. Manualstativ, også Utfall med manualer");
    // The "?" shows for the launch Exercise at this station…
    await expect(howToButton(page, "Bicepscurl")).toBeVisible();
    // …and goes away for the one switched to, which has no How-To.
    await page.getByRole("button", { name: ui["logging.switch"].replace("{exercise}", "Utfall med manualer"), exact: true }).click();
    await expect(title(page, "Utfall med manualer")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Slik gjør du det/ })).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // The sheet is whole: the fields and LOGG SETT are there, nothing empty in the title row.
    await expect(kg(page)).toBeVisible();
    await expect(logButton(page)).toBeInViewport({ ratio: 1 });
    expect(await axeViolations(page)).toEqual([]);
  });

  test("after one online visit, the How-To animation shows offline", async ({ page, context }) => {
    await startSession(page);
    await waitForServiceWorker(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
    await walkTo(page, TAGS_A[1]);
    await howToButton(page, "Knebøy").click();
    await expect(page.getByRole("dialog").getByRole("img", { name: "Buddy viser knebøy", exact: true })).toBeVisible();
    await context.setOffline(false);
  });
});

/** Records every pose Buddy takes in the room, and whether the heart showed with each. */
async function recordPoses(page: Page) {
  await page.evaluate(() => {
    const log: { pose: string; heart: boolean; at: number }[] = [];
    (window as unknown as { poseLog: typeof log }).poseLog = log;
    const read = () => {
      const el = document.querySelector(".room-buddy .buddy");
      const pose = el?.getAttribute("data-pose");
      if (!pose || log.at(-1)?.pose === pose) return;
      log.push({ pose, heart: document.querySelector(".room-buddy .buddy-heart") !== null, at: performance.now() });
    };
    read();
    new MutationObserver(read).observe(document.querySelector(".room-viewport")!, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-pose"],
    });
  });
}
const poseLog = (page: Page) =>
  page.evaluate(() => (window as unknown as { poseLog: { pose: string; heart: boolean; at: number }[] }).poseLog);
const buddyPose = (page: Page) => page.locator(".room-buddy .buddy");
const heart = (page: Page) => page.locator(".room-buddy .buddy-heart");

test.describe("Buddy's reaction to a logged Set (Story 7.6) on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("he lifts 1.2 s, cheers 0.7 s with a heart, sips while I rest, and the sheet is untouched", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await recordPoses(page);
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "idle");
    await logValues(page, "60", "8");

    // The Toast, the one announcement and the next prefill are the Set's feedback; the reaction
    // is Buddy's pose only.
    await expect(toast(page)).toHaveText("Sett 1 logget · 60 kg × 8");
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "lift");
    const lifting = buddyPose(page).locator("svg");
    expect(await lifting.evaluate((el) => getComputedStyle(el).animationName)).toBe("buddy-walk");
    expect(await lifting.evaluate((el) => getComputedStyle(el).animationDuration)).toBe("1.2s");
    expect(await lifting.evaluate((el) => getComputedStyle(el).animationTimingFunction)).toBe("steps(1)");
    await expect(heart(page)).toHaveCount(0);

    await expect(buddyPose(page)).toHaveAttribute("data-pose", "set-cheer");
    await expect(heart(page)).toBeVisible();
    expect(await buddyPose(page).locator("svg").evaluate((el) => getComputedStyle(el).animationDuration)).toBe("0.7s");
    expect(await heart(page).evaluate((el) => getComputedStyle(el).animationDuration)).toBe("0.7s");
    expect(await heart(page).evaluate((el) => getComputedStyle(el).animationTimingFunction)).toBe("steps(8)");
    expect(await heart(page).evaluate((el) => el.getAttribute("aria-hidden"))).toBe("true");
    // Whole art pixels at the room's 3× scale.
    const box = (await heart(page).boundingBox())!;
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([21, 18]);

    await expect(buddyPose(page)).toHaveAttribute("data-pose", "sip");
    await expect(heart(page)).toHaveCount(0);
    expect(await buddyPose(page).locator("svg").evaluate((el) => getComputedStyle(el).animationDuration)).toBe("1.6s");
    // The rest state is the same as ever: the caption and the count-up.
    await expect(sheet(page, "Benkpress").getByText(REST, { exact: true })).toBeVisible();
    await expect(buddy(page)).toHaveAccessibleName(ui["buddy.a11y.happy"]);

    const poses = await poseLog(page);
    expect(poses.map((p) => p.pose)).toEqual(["idle", "lift", "set-cheer", "sip"]);
    expect(poses.find((p) => p.pose === "set-cheer")!.heart).toBe(true);
    // The lift ran about 1.2 s, the cheer about 0.7 s (generous bounds: the machine may be slow).
    expect(poses[2].at - poses[1].at).toBeGreaterThanOrEqual(1100);
    expect(poses[3].at - poses[2].at).toBeGreaterThanOrEqual(600);
    expect(poses[3].at - poses[2].at).toBeLessThan(1500);
  });

  test("it never waits for the animation: three quick taps commit three Sets while he is still lifting", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { setCommits: number[] };
      w.setCommits = [];
      const transaction = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (
        this: IDBDatabase,
        ...args: Parameters<IDBDatabase["transaction"]>
      ): IDBTransaction {
        const tx = transaction.apply(this, args);
        const names = typeof args[0] === "string" ? [args[0]] : [...args[0]];
        if (args[1] === "readwrite" && names.includes("sets")) {
          tx.addEventListener("complete", () => w.setCommits.push(performance.now()));
        }
        return tx;
      };
    });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await recordPoses(page);
    await expect(logButton(page)).toBeVisible();
    // Three taps back to back in the page, each acted on before the next: LOGG SETT is never
    // disabled or covered while he lifts.
    const taps = await page.evaluate(async (label) => {
      const button = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === label)!;
      const times: number[] = [];
      for (let i = 0; i < 3; i++) {
        times.push(performance.now());
        button.click();
        // The button stays enabled and the page keeps handling input between taps.
        if (button.disabled || button.getAttribute("aria-disabled") === "true") throw new Error("LOGG SETT is disabled");
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return times;
    }, ui["logging.log"]);
    await expect(toast(page)).toHaveText(/^Sett 3 logget/);
    const { setCommits } = await page.evaluate(() => ({
      setCommits: (window as unknown as { setCommits: number[] }).setCommits,
    }));
    expect(setCommits).toHaveLength(3);
    const poses = await poseLog(page);
    const liftedAt = poses.find((p) => p.pose === "lift")!.at;
    // Every commit happened inside the first lift's 1.2 s, so none waited for it, and each came
    // well under a second after its tap.
    for (const [i, committed] of setCommits.entries()) {
      expect(committed).toBeLessThan(liftedAt + 1200);
      expect(committed - taps[i]).toBeLessThan(1000);
    }
    expect(await readStore(page, "sets")).toHaveLength(3);
    // The newest Set restarted the reaction: he is still lifting or already cheering, never stuck.
    await expect(buddyPose(page)).toHaveAttribute("data-pose", /lift|set-cheer/);
    await expect(pips(page)).toHaveText([/Sett 1,.*logget/, /Sett 2,.*logget/, /Sett 3,.*logget/]);
  });

  test("a walk ends the reaction: he never goes back to the sip", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await logValues(page, "60", "8");
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "lift");
    await recordPoses(page);
    await tag(page, TAGS_A[1]).focus();
    await page.keyboard.press("Enter");
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "walk");
    await waitForArrival(page);
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "idle");
    await page.waitForTimeout(3500);
    expect((await poseLog(page)).map((p) => p.pose)).not.toContain("sip");
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "idle");
  });

  test("reduced motion: one static cheer frame with the heart, no lift and no sip, then idle", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    await recordPoses(page);
    await logValues(page, "60", "8");
    await expect(toast(page)).toHaveText("Sett 1 logget · 60 kg × 8");
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "set-cheer");
    await expect(heart(page)).toBeVisible();
    expect(await buddyPose(page).locator("svg").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    expect(await heart(page).evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "idle", { timeout: 6000 });
    await page.waitForTimeout(500);
    expect((await poseLog(page)).map((p) => p.pose)).toEqual(["idle", "set-cheer", "idle"]);
  });

  test("in a dark room the cream rim follows Buddy in every pose, and the heart", async ({ page }) => {
    await page.goto("/buddy/rommet");
    await page
      .getByRole("button", { name: `${ui["rommet.legend.wall"]}: ${ui["rommet.option.nattokt"]}`, exact: true })
      .click();
    await expect(page.getByTestId("room-preview")).toBeVisible();
    // The pick is saved (the room reads it from the store) before the room opens.
    await expect.poll(async () => (await readStore(page, "roomColors")).map((r) => r.wall)).toEqual(["nattokt"]);
    await startSession(page);
    await expect(page.locator(".room-viewport")).toHaveAttribute("data-rim", "on");
    await walkTo(page, TAGS_A[0]);
    await logValues(page, "60", "8");
    const filter = (selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).filter);
    const RIM = "rgb(255, 244, 228)";
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "lift");
    expect(await filter(".room-buddy .buddy")).toContain(RIM);
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "set-cheer");
    expect(await filter(".room-buddy .buddy")).toContain(RIM);
    expect(await filter(".room-buddy .buddy-heart")).toContain(RIM);
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "sip");
    expect(await filter(".room-buddy .buddy")).toContain(RIM);
  });

  test("a Set logged on a phone does not move focus or the layout", async ({ page }) => {
    await startSession(page);
    await walkTo(page, TAGS_A[0]);
    // The sheet has slid up and settled.
    await sheet(page, "Benkpress").evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const before = (await logButton(page).boundingBox())!;
    await logValues(page, "60", "8");
    await expect(buddyPose(page)).toHaveAttribute("data-pose", "lift");
    await expect(logButton(page)).toBeFocused();
    expect(await logButton(page).boundingBox()).toEqual(before);
    expect(await axeViolations(page)).toEqual([]);
  });
});
