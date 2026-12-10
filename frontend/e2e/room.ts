// Shared Gym Room helpers for the e2e specs (Stories 1.5–1.7).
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
