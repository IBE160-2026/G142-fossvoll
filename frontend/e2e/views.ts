import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import ui from "../../content/ui.nb.json" with { type: "json" };

/** Every shipped view, with its document title, HTTP status and whether it is a tab view. */
export const VIEWS = [
  { path: "/", title: `${ui["screen.hjem.title"]} – ${ui["app.name"]}`, status: 200, tab: true },
  { path: "/plan", title: `${ui["screen.plan.title"]} – ${ui["app.name"]}`, status: 200, tab: true },
  { path: "/fremgang", title: `${ui["screen.fremgang.title"]} – ${ui["app.name"]}`, status: 200, tab: true },
  { path: "/buddy", title: `${ui["screen.buddy.title"]} – ${ui["app.name"]}`, status: 200, tab: true },
  { path: "/buddy/utseende", title: `${ui["screen.utseende.title"]} – ${ui["app.name"]}`, status: 200, tab: false },
  { path: "/buddy/rommet", title: `${ui["screen.rommet.title"]} – ${ui["app.name"]}`, status: 200, tab: false },
  { path: "/buddy/innstillinger", title: `${ui["screen.innstillinger.title"]} – ${ui["app.name"]}`, status: 200, tab: false },
  { path: "/buddy/premium", title: `${ui["screen.premium.title"]} – ${ui["app.name"]}`, status: 200, tab: false },
  // Outside the tab shell and the onboarding gate (Story 8.2). Without a token the reset page
  // shows its dead-link state.
  { path: "/glemt-passord", title: `${ui["screen.reset.title"]} – ${ui["app.name"]}`, status: 200, tab: false },
  { path: "/logg-inn", title: `${ui["screen.signin.title"]} – ${ui["app.name"]}`, status: 200, tab: false },
  // Outside the tab shell and the onboarding gate (Story 8.5): readable before onboarding.
  { path: "/personvern", title: `${ui["screen.personvern.title"]} – ${ui["app.name"]}`, status: 200, tab: false },
  {
    path: "/komponenter",
    title: `${ui["screen.komponenter.title"]} – ${ui["app.name"]}`,
    status: 200,
    tab: false,
  },
  // Any unknown path: the bokmål not-found view.
  {
    path: "/finnes-ikke",
    title: `${ui["screen.not-found.title"]} – ${ui["app.name"]}`,
    status: 404,
    tab: false,
  },
] as const;

/**
 * The Gym Room. Not in VIEWS: it needs an open Session (started from Hjem), else it
 * replaces itself with Hjem. Its title carries the Workout name.
 */
export const ROOM_VIEW = {
  path: "/rom",
  title: (workout: string) => `${ui["rom.document-title"].replace("{workout}", workout)} – ${ui["app.name"]}`,
} as const;

const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** WCAG 2.2 AA violations on the page as it is now, one line each. */
export async function axeViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

/** Controls (links, buttons, focusable) visible on the page that are under 44 × 44 px. */
export async function smallControls(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a, button, [tabindex='0']")]
      .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === "fixed")
      .map((el) => ({ el: el.textContent?.trim() || el.getAttribute("aria-label"), r: el.getBoundingClientRect() }))
      // Whole px: a transformed room can measure 43.999996 for a 44 px control.
      .filter(({ r }) => Math.round(r.width) < 44 || Math.round(r.height) < 44)
      .map(({ el, r }) => `${el} ${r.width}×${r.height}`),
  );
}

export { ui };

/**
 * `axeViolations` with the page scrolled to its end: on a long screen an element at the bottom
 * edge of the first viewport is half out of view, which axe's target-size rule counts as small.
 */
export async function axeViolationsAtEnd(page: Page): Promise<string[]> {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  return axeViolations(page);
}
