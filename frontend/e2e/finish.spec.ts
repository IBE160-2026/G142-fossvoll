// Story 1.10: finish at the Garderobe with one celebration.
import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import buddy from "../../content/buddy.nb.json" with { type: "json" };
import {
  backButton,
  choiceBox,
  EXERCISES_A,
  garderobe,
  openSessionId,
  scrollsSideways,
  seedSets,
  startButton,
  startSession,
  waitForAppStart,
  waitForArrival,
} from "./room";
import { axeViolations, smallControls, ui } from "./views";

const line = (category: string) => buddy.lines.find((l) => l.category === category)!.text;
const NEXT_B = ui["hjem.next"].replace("{workout}", "Helkropp B");
const status = (level: number, xp: number) =>
  ui["finish.status"].replace("{level}", String(level)).replace("{xp}", String(xp));

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: /^Økt fullført!/ });
const summary = (page: Page) => page.locator(".level-up-summary");
const xpTotal = (page: Page) => page.locator(".level-up-xp");
const earlyDialog = (page: Page) => page.getByRole("dialog", { name: ui["rom.finish-early.question"] });
const radio = (page: Page, group: string, option: string) =>
  page.getByRole("radiogroup", { name: group, exact: true }).getByRole("radio", { name: option, exact: true });
const done = (page: Page) => page.getByRole("button", { name: new RegExp(`^${ui["finish.done"]}$`, "i") });
const skipQuestions = (page: Page) => page.getByRole("button", { name: ui["finish.questions.skip"], exact: true });
const speech = (page: Page) => page.locator("#finish-speech p");

interface StoredEvent {
  id: string;
  type: string;
  data: Record<string, unknown>;
}

/** Every event and outbox entry, straight from IndexedDB. */
const readStore = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ events: StoredEvent[]; outbox: StoredEvent[] }>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["events", "outbox"], "readonly");
          const events = tx.objectStore("events").getAll();
          const outbox = tx.objectStore("outbox").getAll();
          tx.oncomplete = () => {
            idb.close();
            resolve({ events: events.result, outbox: outbox.result });
          };
        };
      }),
  );
const ofType = async (page: Page, type: string) => (await readStore(page)).events.filter((e) => e.type === type);

/** Tombstones the newest Set of the open Session straight in IndexedDB. */
const deleteNewestSet = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction("sets", "readwrite");
          const store = tx.objectStore("sets");
          const request = store.getAll();
          request.onsuccess = () => {
            const sets = (request.result as { id: string; deletedAt: string | null }[]).sort((a, b) =>
              a.id < b.id ? -1 : 1,
            );
            const newest = sets.at(-1)!;
            store.put({ ...newest, deletedAt: new Date().toISOString() });
          };
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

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

/** A started Session with `entries` Sets seeded, reloaded into the room. */
async function roomWith(page: Page, entries: readonly (readonly [string, number])[]) {
  await startSession(page);
  await seedSets(page, entries);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
}

const ALL_18 = EXERCISES_A.map((id) => [id, 3] as const);

/** Back with every Exercise done finishes at once; a tap skips straight to the Finish view. */
async function finishAndSkip(page: Page) {
  await backButton(page).click();
  await page.locator(".finish-skip").click();
  await expect(heading(page)).toBeFocused();
}

test.describe("finish on a 375 × 812 phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("full: Avslutt økta under the Garderobe → the Finish view; Passe + Høy, FERDIG → Hjem Nivå 2, Helkropp B", async ({
    page,
  }) => {
    await roomWith(page, ALL_18);
    const sessionId = await openSessionId(page);
    await recordStatus(page);

    await garderobe(page).focus();
    await page.keyboard.press("Enter");
    await waitForArrival(page);
    await expect(choiceBox(page, ui["rom.choose.finish"])).toBeFocused();
    const tapped = Date.now();
    await choiceBox(page, ui["rom.choose.finish"]).click();

    // Saved before the animation: the finish is there while Buddy still cheers in the room.
    await expect.poll(async () => (await ofType(page, "SessionFinished")).length).toBe(1);
    await expect(page.locator(".room-buddy .buddy-glow[data-pose=cheer]")).toBeVisible();
    await expect(page.getByRole("progressbar", { name: ui["xp.bar.label"] }).first()).toHaveAttribute(
      "aria-valuetext",
      "320 av 320 XP",
    );

    // Within 2 s, with no tap: the Finish view, focus on its heading.
    await expect(heading(page)).toBeFocused({ timeout: 2500 });
    expect(Date.now() - tapped).toBeLessThan(2600);
    await expect(heading(page)).toHaveAccessibleName("Økt fullført! Nivå 2!");
    await expect(page).toHaveTitle("Økt fullført – RepRoute");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("navigation", { name: ui["tab.nav.label"] })).toHaveCount(0);
    await expect(summary(page)).toHaveText(/^Helkropp A · 6 øvelser · 18 sett · \d+ min$/);
    await expect(xpTotal(page)).toHaveText("+320");
    const bar = page.getByRole("progressbar", { name: ui["xp.bar.label"], exact: true });
    await expect(bar).toHaveAttribute("aria-valuetext", "320 av 320 XP");
    await expect(bar).toHaveAttribute("aria-valuenow", "320");
    await expect(bar).toHaveAttribute("aria-valuemax", "320");
    await expect(page.locator(".finish-scene .buddy-glow")).toBeVisible();
    await expect(speech(page)).toHaveText(line("finish-skip"));
    await expect.poll(() => statusLog(page)).toEqual([status(2, 320)]);
    expect((await ofType(page, "SessionFinished"))[0]).toMatchObject({
      id: sessionId,
      data: { loggedSetCount: 18 },
    });
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);

    // The questions: radios with aria-checked and ▶; Buddy's line follows the answers.
    const passe = radio(page, ui["finish.feeling.question"], "Passe");
    await passe.click();
    await expect(passe).toHaveAttribute("aria-checked", "true");
    await expect(radio(page, ui["finish.feeling.question"], "Lett")).toHaveAttribute("aria-checked", "false");
    for (const option of await page.locator(".segmented-option").all()) {
      expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await expect(speech(page)).toHaveText(line("finish-passe"));
    await radio(page, ui["finish.energy.question"], "Høy").click();
    await expect(speech(page)).toHaveText(line("finish-passe"));
    expect(await axeViolations(page)).toEqual([]);

    await done(page).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("main").getByRole("heading", { level: 1, name: ui["screen.hjem.title"] })).toBeFocused();
    const feedback = await ofType(page, "SessionFeedback");
    expect(feedback).toEqual([
      expect.objectContaining({ data: { sessionId, feeling: "passe", energy: "hoy" } }),
    ]);
    expect((await readStore(page)).outbox.filter((e) => e.type === "SessionFeedback")).toHaveLength(1);

    const hjem = async () => {
      await expect(page.locator(".level-badge")).toHaveText(/^Nivå\s*2$/);
      await expect(page.getByText(NEXT_B, { exact: true })).toBeVisible();
      await expect(page.getByRole("progressbar", { name: ui["xp.bar.label"], exact: true })).toHaveAttribute(
        "aria-valuenow",
        "0",
      );
      await expect(page.locator(".buddy-glow")).toHaveCount(0);
      // The finish fills one Ukemål pip (goal 3 from onboarding).
      await expect(page.getByText(ui["ukemal.line"].replace("{n}", "1").replace("{goal}", "3"), { exact: true })).toBeVisible();
      await expect(page.locator(".ukemal-pip[data-filled=true]")).toHaveCount(1);
    };
    await hjem();
    await page.reload();
    await waitForAppStart(page);
    await hjem();
    // The celebration never replays: the room has no open Session.
    await page.goto("/rom");
    await expect(page).toHaveURL(/\/$/);
  });

  test("extras: 20 Sets, Back finishes at once; a tap skips the animation and does nothing else", async ({ page }) => {
    await roomWith(page, [...ALL_18, [EXERCISES_A[0], 2]]);
    await backButton(page).click();
    await expect(page.locator(".finish-skip")).toBeAttached();
    // A tap on the room (over a station tag) only skips.
    await page.mouse.click(120, 400);
    await expect(heading(page)).toBeFocused({ timeout: 500 });
    await expect(heading(page)).toHaveAccessibleName("Økt fullført! Nivå 2!");
    await expect(summary(page)).toHaveText(/ · 20 sett · /);
    await expect(xpTotal(page)).toHaveText("+350");
    expect(await ofType(page, "SessionFinished")).toEqual([
      expect.objectContaining({ data: expect.objectContaining({ loggedSetCount: 20 }) }),
    ]);
  });

  test("early: Back asks first; Fortsett and Esc write nothing; Avslutt og lagre → 5 sett, +125 XP", async ({
    page,
  }) => {
    await roomWith(page, [
      [EXERCISES_A[0], 3],
      [EXERCISES_A[1], 2],
    ]);
    await backButton(page).click();
    await expect(earlyDialog(page)).toBeVisible();
    const keep = earlyDialog(page).getByRole("button", { name: ui["rom.finish-early.continue"], exact: true });
    await expect(keep).toBeFocused();
    await expect(earlyDialog(page).getByRole("button")).toHaveText([
      ui["rom.finish-early.continue"],
      ui["rom.finish-early.finish"],
    ]);
    expect(await axeViolations(page)).toEqual([]);
    await keep.click();
    await expect(earlyDialog(page)).toBeHidden();

    await backButton(page).click();
    await expect(earlyDialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(earlyDialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(page.locator(".room-buddy .buddy-glow")).toHaveCount(0);
    expect(await ofType(page, "SessionFinished")).toEqual([]);

    await backButton(page).click();
    await earlyDialog(page).getByRole("button", { name: ui["rom.finish-early.finish"], exact: true }).click();
    await expect(heading(page)).toBeFocused({ timeout: 2500 });
    await expect(heading(page)).toHaveAccessibleName("Økt fullført! Nivå 2!");
    await expect(summary(page)).toHaveText(/^Helkropp A · 6 øvelser · 5 sett · \d+ min$/);
    await expect(xpTotal(page)).toHaveText("+125");
  });

  test("deleted: 8 logged, 1 deleted → 7 sett, +170 XP", async ({ page }) => {
    await startSession(page);
    await seedSets(page, [
      [EXERCISES_A[0], 3],
      [EXERCISES_A[1], 3],
      [EXERCISES_A[2], 2],
    ]);
    await deleteNewestSet(page);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Helkropp A" })).toBeVisible();
    await backButton(page).click();
    await earlyDialog(page).getByRole("button", { name: ui["rom.finish-early.finish"], exact: true }).click();
    await expect(heading(page)).toBeFocused({ timeout: 2500 });
    await expect(summary(page)).toHaveText(/ · 7 sett · /);
    await expect(xpTotal(page)).toHaveText("+170");
  });

  test("double: a second tap writes no second finish; one finished in another tab sends this room to Hjem", async ({
    page,
    context,
  }) => {
    await roomWith(page, ALL_18);
    await garderobe(page).focus();
    await page.keyboard.press("Enter");
    await waitForArrival(page);
    await choiceBox(page, ui["rom.choose.finish"]).dblclick();
    await expect(heading(page)).toBeFocused({ timeout: 2500 });
    expect(await ofType(page, "SessionFinished")).toHaveLength(1);

    // Another tab finishes the next Session while this one is in its room.
    await done(page).click();
    await expect(page).toHaveURL(/\/$/);
    await waitForAppStart(page);
    await startButton(page).click();
    await expect(page.getByRole("heading", { level: 1, name: "Helkropp B" })).toBeVisible();
    await seedSets(page, [["exercise.squat-barbell", 1]]);
    await page.reload();
    const other = await context.newPage();
    await other.setViewportSize({ width: 375, height: 812 });
    await other.goto("/rom");
    await expect(other.getByRole("heading", { level: 1, name: "Helkropp B" })).toBeVisible();
    await backButton(other).click();
    await earlyDialog(other).getByRole("button", { name: ui["rom.finish-early.finish"], exact: true }).click();
    await expect(heading(other)).toBeFocused({ timeout: 2500 });
    await expect(heading(other)).toHaveAccessibleName("Økt fullført! Nivå 3!");
    await expect(page).toHaveURL(/\/$/);
    expect(await ofType(page, "SessionFinished")).toHaveLength(2);
  });

  test("Hopp over: hides the questions, shows the skip line; FERDIG writes no SessionFeedback", async ({ page }) => {
    await roomWith(page, ALL_18);
    await finishAndSkip(page);
    await radio(page, ui["finish.feeling.question"], "Lett").click();
    await expect(speech(page)).toHaveText(line("finish-lett"));
    await radio(page, ui["finish.energy.question"], "Lav").click();
    await expect(speech(page)).toHaveText(line("finish-lav"));
    await skipQuestions(page).click();
    await expect(page.getByRole("radiogroup")).toHaveCount(0);
    await expect(speech(page)).toHaveText(line("finish-skip"));
    await expect(speech(page)).toBeFocused();
    await done(page).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".level-badge")).toHaveText(/^Nivå\s*2$/);
    expect(await ofType(page, "SessionFeedback")).toEqual([]);
  });

  test("a failed SessionFeedback write still goes to Hjem, with the error logged", async ({ page }) => {
    await page.addInitScript(() => {
      const add = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
        if (this.name === "events" && (value as { type?: string })?.type === "SessionFeedback") {
          throw new DOMException("SessionFeedback write failed", "UnknownError");
        }
        return add.call(this, value, key);
      };
    });
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await roomWith(page, ALL_18);
    await finishAndSkip(page);
    await radio(page, ui["finish.feeling.question"], "Tung").click();
    await done(page).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".level-badge")).toHaveText(/^Nivå\s*2$/);
    expect(await ofType(page, "SessionFeedback")).toEqual([]);
    expect(errors.some((e) => e.includes("could not save the Finish answers"))).toBe(true);
  });

  test("keyboard only: Back, a key skips, the questions by arrow keys, FERDIG", async ({ page }) => {
    await roomWith(page, ALL_18);
    const sessionId = await openSessionId(page);
    await backButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".finish-skip")).toBeAttached();
    // The key that skips does nothing else (Enter on Back would ask again).
    await page.keyboard.press("Enter");
    await expect(heading(page)).toBeFocused({ timeout: 500 });
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.keyboard.press("Tab");
    await expect(skipQuestions(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(radio(page, ui["finish.feeling.question"], "Lett")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    const passe = radio(page, ui["finish.feeling.question"], "Passe");
    await expect(passe).toBeFocused();
    await expect(passe).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Tab");
    await expect(radio(page, ui["finish.energy.question"], "Lav")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(radio(page, ui["finish.energy.question"], "Høy")).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Home");
    const lav = radio(page, ui["finish.energy.question"], "Lav");
    await expect(lav).toBeFocused();
    await expect(lav).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("End");
    const hoy = radio(page, ui["finish.energy.question"], "Høy");
    await expect(hoy).toBeFocused();
    await expect(hoy).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Tab");
    await expect(done(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);
    expect(await ofType(page, "SessionFeedback")).toEqual([
      expect.objectContaining({ data: { sessionId, feeling: "passe", energy: "hoy" } }),
    ]);
  });
});

test.describe("finish, docked at 1280 × 800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("arriving at the Garderobe with stations left asks first", async ({ page }) => {
    await roomWith(page, [[EXERCISES_A[0], 1]]);
    await garderobe(page).click();
    await expect(earlyDialog(page)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(earlyDialog(page)).toBeHidden();
    expect(await ofType(page, "SessionFinished")).toEqual([]);
  });

  test("Avslutt og lagre → the Finish view: axe clean, no sideways scroll", async ({ page }) => {
    await roomWith(page, [[EXERCISES_A[0], 1]]);
    await garderobe(page).click();
    await earlyDialog(page).getByRole("button", { name: ui["rom.finish-early.finish"], exact: true }).click();
    await expect(heading(page)).toBeFocused({ timeout: 2500 });
    await expect(summary(page)).toHaveText(/ · 1 sett · /);
    expect(await axeViolations(page)).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a static cheer for a short beat, no walk out, no twinkle; then the Finish view", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await roomWith(page, ALL_18);
    await backButton(page).click();
    const cheering = page.locator(".room-buddy .buddy-glow[data-pose=cheer]");
    await expect(cheering).toBeVisible();
    expect(await cheering.locator("svg").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await expect(page.locator(".buddy-exit")).toHaveCount(0);
    await expect(heading(page)).toBeFocused({ timeout: 2000 });
    expect(await page.locator(".level-up-twinkle").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});

test.describe("Finish view reflow", () => {
  /** A finish with all 18 Sets, skipped straight to the Finish view. */
  async function finishView(page: Page) {
    await roomWith(page, ALL_18);
    await finishAndSkip(page);
  }

  test("320 × 640: axe clean, no small controls, no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await finishView(page);
    expect(await scrollsSideways(page)).toBe(false);
    expect(await smallControls(page)).toEqual([]);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("200 % text: no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 1280 });
    await finishView(page);
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await expect(heading(page)).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
  });

  test("812 × 375: no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 812, height: 375 });
    await finishView(page);
    expect(await scrollsSideways(page)).toBe(false);
    expect(await axeViolations(page)).toEqual([]);
  });
});
