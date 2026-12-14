import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";
import { VIEWS, smallControls, ui } from "./views";

const TAB_VIEWS = VIEWS.filter((v) => v.tab);
const mainNav = (page: Page) => page.getByRole("navigation", { name: ui["tab.nav.label"] });

test.describe("every view", () => {
  for (const view of VIEWS) {
    test(`${view.path}: one h1, one status region, title, lang`, async ({ page }) => {
      const response = await page.goto(view.path);
      expect(response?.status()).toBe(view.status);
      await expect(page).toHaveTitle(view.title);
      await expect(page.locator("html")).toHaveAttribute("lang", "nb");
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator('[role="status"]')).toHaveCount(1);
      await expect(page.locator('[role="status"]')).toHaveAttribute("aria-live", "polite");
    });

    test(`${view.path}: no horizontal scroll at 320 × 640`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(view.path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  for (const path of ["/", "/komponenter"]) {
    test(`${path}: every control is at least 44 × 44 px`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      expect(await smallControls(page)).toEqual([]);
    });
  }

  test("Choice dialog options are at least 44 × 44 px at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/komponenter");
    await page.getByRole("button", { name: ui["kit.dialog.open"] }).click();
    const options = page.getByRole("dialog").getByRole("button");
    await expect(options).toHaveCount(3);
    for (const box of await options.evaluateAll((els) =>
      els.map((el) => ({ w: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height })),
    )) {
      expect(box.w).toBeGreaterThanOrEqual(44);
      expect(box.h).toBeGreaterThanOrEqual(44);
    }
  });

  test("not-found view links back to Hjem", async ({ page }) => {
    await page.goto("/finnes-ikke");
    await expect(page.getByText(ui["screen.not-found.line"])).toBeVisible();
    await page.getByRole("link", { name: ui["screen.not-found.home"] }).click();
    await expect(page).toHaveTitle(VIEWS[0].title);
  });

  test("/komponenter is not in the Tab bar and is not indexed", async ({ page }) => {
    await page.goto("/");
    await expect(mainNav(page).getByRole("link")).toHaveCount(4);
    await expect(mainNav(page).locator('a[href="/komponenter"]')).toHaveCount(0);
    await page.goto("/komponenter");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test.describe("tab shell", () => {
  for (const view of TAB_VIEWS) {
    test(`${view.path}: teal header bar with RepRoute above the content`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(view.path);
      const header = page.getByRole("banner");
      await expect(header).toHaveCount(1);
      if (view.path === "/") {
        // On Hjem the HUD takes the title slot: Level and the XP bar, no "RepRoute".
        await expect(header.getByText(`${ui["hud.level"]} 1`)).toBeVisible();
        await expect(header.getByRole("progressbar", { name: ui["xp.bar.label"] })).toBeVisible();
        await expect(header.getByText(ui["app.name"], { exact: true })).toHaveCount(0);
      } else {
        const name = header.getByText(ui["app.name"], { exact: true });
        await expect(name).toBeVisible();
        expect(await name.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Pixelify Sans");
      }
      expect(await header.locator(".header-bar").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
        "rgb(29, 74, 76)",
      );
      const headerBox = (await header.boundingBox())!;
      const mainBox = (await page.getByRole("main").boundingBox())!;
      expect(headerBox.y).toBe(0);
      expect(mainBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);
      // Online: no Offline indicator.
      await expect(page.getByRole("button", { name: ui["offline.indicator"] })).toHaveCount(0);
    });
  }

  test("the viewport covers the notch and the app links its manifest", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/icons/apple-touch-icon.png");
  });

  test("tapping Plan on a 375 px phone marks it active and shows the Plan view", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const nav = mainNav(page);
    const box = await nav.boundingBox();
    expect(box!.y + box!.height).toBeCloseTo(812, 0);

    await nav.getByRole("link", { name: ui["tab.plan"] }).click();
    await expect(page).toHaveURL(/\/plan$/);
    await expect(page).toHaveTitle(`${ui["screen.plan.title"]} – ${ui["app.name"]}`);
    await expect(nav.getByRole("link", { name: ui["tab.plan"] })).toHaveAttribute("aria-current", "page");
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.plan.title"] })).toBeVisible();
  });

  test("the tabs sit in a 96 px left rail at 1280 px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/fremgang");
    const box = await mainNav(page).boundingBox();
    expect(box).toMatchObject({ x: 0, y: 0, width: 96, height: 800 });
    await expect(mainNav(page).getByRole("link", { name: ui["tab.fremgang"] })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("keyboard tab switching sets aria-current and focuses the h1", async ({ page }) => {
    await page.goto("/");
    // First load: focus stays where the browser puts it, not on the h1.
    await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();

    for (const view of [...TAB_VIEWS.slice(1), TAB_VIEWS[0]]) {
      const link = mainNav(page).locator(`a[href="${view.path}"]`);
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveTitle(view.title);
      await expect(link).toHaveAttribute("aria-current", "page");
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toBeFocused();
      if (view.path === "/") {
        await expect(h1).toHaveText(ui["screen.hjem.title"]);
        await expect(page.getByRole("button", { name: new RegExp(ui["hjem.start"], "i") })).toBeVisible();
      } else if (view.path === "/plan") {
        await expect(h1).toHaveText(ui["screen.plan.title"]);
      } else if (view.path === "/fremgang") {
        await expect(h1).toHaveText(ui["screen.fremgang.title"]);
      } else {
        // The Buddy tab: the room's Buddy and the first Menu row (see utseende.spec.ts).
        await expect(h1).toHaveText(ui["screen.buddy.title"]);
        await expect(page.getByRole("link", { name: ui["buddy.menu.utseende"], exact: true })).toBeVisible();
      }
    }
  });

  test("entering the tabs from outside by keyboard focuses the h1", async ({ page }) => {
    await page.goto("/komponenter");
    await page.getByRole("button", { name: ui["a11y.close"] }).focus();
    await page.keyboard.press("Tab");
    const link = page.getByRole("region", { name: ui["kit.section.text-link"] }).getByRole("link");
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveTitle(`${ui["screen.fremgang.title"]} – ${ui["app.name"]}`);
    await expect(page.getByRole("heading", { level: 1, name: ui["screen.fremgang.title"] })).toBeFocused();
  });
});

test.describe("Pikselstua look", () => {
  test("tokens are CSS variables and the background is the wall", async ({ page }) => {
    await page.goto("/");
    const styles = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const body = getComputedStyle(document.body);
      return {
        wall: root.getPropertyValue("--color-surface-wall").trim(),
        hitMin: root.getPropertyValue("--spacing-hit-min").trim(),
        bodyColor: body.backgroundColor,
        bodyImage: body.backgroundImage,
      };
    });
    expect(styles.wall.toUpperCase()).toBe("#C4734A");
    expect(styles.hitMin).toBe("44px");
    expect(styles.bodyColor).toBe("rgb(196, 115, 74)");
    expect(styles.bodyImage).toContain("repeating-linear-gradient");
  });

  for (const path of ["/", "/komponenter"]) {
    test(`${path}: no radius, blurred shadow or gradient on UI surfaces`, async ({ page }) => {
      await page.goto(path);
      const offenders = await page.evaluate(() => {
        const bad: string[] = [];
        // Split a computed box-shadow list on commas outside rgb(...).
        const shadows = (value: string) => value.split(/,(?![^(]*\))/).map((s) => s.trim());
        for (const el of document.body.querySelectorAll("*")) {
          const s = getComputedStyle(el);
          const name = `${el.tagName.toLowerCase()}.${el.getAttribute("class") ?? ""}`;
          if (["Top", "Bottom"].some((y) => ["Left", "Right"].some((x) => {
            const r = s.getPropertyValue(`border-${y.toLowerCase()}-${x.toLowerCase()}-radius`);
            return r !== "0px";
          }))) bad.push(`radius ${name}`);
          // Future days in the streak calendar are hatched on purpose (hard-stop stripes, DESIGN.md);
          // they exist only on weekdays before Sunday, so the check must not depend on the date.
          const hatched = el.matches('.streak-cell[data-state="future"]');
          if (s.backgroundImage !== "none" && !hatched) bad.push(`background-image ${name}`);
          if (s.boxShadow !== "none") {
            for (const shadow of shadows(s.boxShadow)) {
              const lengths = shadow.replace(/rgba?\([^)]*\)/, "").match(/-?[\d.]+px/g) ?? [];
              if (lengths[2] && parseFloat(lengths[2]) !== 0) bad.push(`blur ${name}`);
            }
          }
        }
        return bad;
      });
      expect(offenders).toEqual([]);
    });
  }

  test("the primary button shows the pressed state while held", async ({ page }) => {
    await page.goto("/komponenter");
    const button = page.getByRole("button", { name: ui["kit.button.primary"] });
    const shadowAt = () => button.evaluate((el) => ({ t: getComputedStyle(el).transform, s: getComputedStyle(el).boxShadow }));
    const rest = await shadowAt();
    await button.hover();
    await page.mouse.down();
    const held = await shadowAt();
    await page.mouse.up();
    expect(rest.t).toBe("none");
    expect(held.t).toBe("matrix(1, 0, 0, 1, 0, 3)");
    // The drop (0 6px) is gone while pressed.
    expect(rest.s).toContain("0px 6px 0px 0px");
    expect(held.s).not.toContain("0px 6px 0px 0px");
  });

  test("focus ring: two-tone on cards, single mustard inside bars", async ({ page }) => {
    await page.goto("/plan");
    // Plan's own controls may or may not be rendered yet, so the first Tab stop is not stable:
    // a key press makes focus keyboard-visible, then focus the first Tab bar link directly.
    await page.keyboard.press("Tab");
    await page.locator(".bar a, .bar button").first().focus();
    const inBar = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement!);
      return { outline: s.outlineColor, style: s.outlineStyle, shadow: s.boxShadow, bar: !!document.activeElement!.closest(".bar") };
    });
    expect(inBar).toMatchObject({ bar: true, style: "solid", outline: "rgb(246, 193, 60)", shadow: "none" });

    await page.goto("/komponenter");
    const primary = page.getByRole("button", { name: ui["kit.button.primary"] });
    await primary.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(primary).toBeFocused();
    const onCard = await primary.evaluate((el) => {
      const s = getComputedStyle(el);
      return { outline: s.outlineColor, style: s.outlineStyle, shadow: s.boxShadow };
    });
    expect(onCard.style).toBe("solid");
    expect(onCard.outline).toBe("rgb(17, 48, 47)");
    expect(onCard.shadow).toContain("rgb(255, 244, 228) 0px 0px 0px 12px");

    // A control without its own box (TextLink) gets the same two-tone ring.
    await page.getByRole("button", { name: ui["a11y.close"] }).focus();
    await page.keyboard.press("Tab");
    const link = page.getByRole("region", { name: ui["kit.section.text-link"] }).getByRole("link");
    await expect(link).toBeFocused();
    const onLink = await link.evaluate((el) => {
      const s = getComputedStyle(el);
      return { outline: s.outlineColor, style: s.outlineStyle, shadow: s.boxShadow };
    });
    expect(onLink.style).toBe("solid");
    expect(onLink.outline).toBe("rgb(17, 48, 47)");
    expect(onLink.shadow).toContain("rgb(255, 244, 228) 0px 0px 0px 12px");
  });

  test("Pixelify Sans is self-hosted and renders æøå", async ({ page }) => {
    const fontRequests: string[] = [];
    page.on("request", (r) => {
      if (r.resourceType() === "font") fontRequests.push(r.url());
    });
    await page.goto("/komponenter");
    const result = await page.evaluate(async () => {
      const loaded = await document.fonts.load('20px "Pixelify Sans"', "æøåÆØÅ");
      return { loaded: loaded.length, check: document.fonts.check('20px "Pixelify Sans"', "æøåÆØÅ") };
    });
    expect(result.loaded).toBeGreaterThan(0);
    expect(result.check).toBe(true);
    const origin = new URL(page.url()).origin;
    expect(fontRequests.length).toBeGreaterThan(0);
    for (const url of fontRequests) expect(new URL(url).origin).toBe(origin);
  });
});

test.describe("kit behaviour", () => {
  test("Choice dialog: safe option focused, Esc cancels, focus returns", async ({ page }) => {
    await page.goto("/komponenter");
    const invoker = page.getByRole("button", { name: ui["kit.dialog.open"] });
    await invoker.click();
    const dialog = page.getByRole("dialog", { name: ui["kit.dialog.question"] });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog.getByRole("button").first()).toHaveText(ui["kit.dialog.cancel"]);
    await expect(dialog.getByRole("button", { name: ui["kit.dialog.cancel"] })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(invoker).toBeFocused();
    await expect(page.getByRole("status")).toHaveText(ui["kit.dialog.status-cancel"]);
  });

  test("Choice dialog: outside tap cancels; confirmation replaces content in place", async ({ page }) => {
    await page.goto("/komponenter");
    const invoker = page.getByRole("button", { name: ui["kit.dialog.open"] });
    await invoker.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(invoker).toBeFocused();

    await invoker.click();
    await page.getByRole("button", { name: ui["kit.dialog.delete"] }).click();
    const confirm = page.getByRole("dialog", { name: ui["kit.dialog.confirm-question"] });
    await expect(confirm).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(confirm.getByRole("button", { name: ui["kit.dialog.keep"] })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(invoker).toBeFocused();
    await expect(page.getByRole("status")).toHaveText(ui["kit.dialog.status-delete"]);
  });

  test("Speech box: ▼ blinks for 5 s at 2 Hz, then advances by keyboard", async ({ page }) => {
    await page.goto("/komponenter");
    const next = page.getByRole("button", { name: ui["a11y.next-message"] });
    const anim = await next.locator("svg").evaluate((el) => {
      const s = getComputedStyle(el);
      return { name: s.animationName, duration: s.animationDuration, count: s.animationIterationCount };
    });
    expect(anim).toEqual({ name: "px-blink", duration: "0.5s", count: "10" });
    // The first Speech box is the one with the button, showing page 1.
    const paragraph = page
      .getByRole("region", { name: ui["kit.section.speech-box"] })
      .locator("p[tabindex='-1']")
      .first();
    await expect(paragraph).toHaveText(ui["kit.speech.page-1"]);
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(paragraph).toHaveText(ui["kit.speech.page-2"]);
    await expect(paragraph).not.toHaveText(ui["kit.speech.page-1"]);
    await expect(page.getByRole("button", { name: ui["a11y.next-message"] })).toHaveCount(0);
    // Last page: focus moves to the message (so it is not also announced).
    await expect(paragraph).toBeFocused();
  });

  test("reduced motion: nothing loops or blinks", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/komponenter");
    const running = await page.evaluate(() =>
      [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).animationName !== "none").length,
    );
    expect(running).toBe(0);
    const more = page.getByRole("button", { name: ui["a11y.next-message"] }).locator("svg");
    await expect(more).toBeVisible();
    expect(await more.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  const showToast = async (page: Page) => {
    // A first visit onboards a fresh install; the fake clock starts only after it.
    await page.goto("/komponenter");
    await page.clock.install({ time: new Date("2026-01-05T10:00:00Z") });
    await page.goto("/komponenter");
    // Paused: only runFor moves time, so actions never eat into the 5 s.
    await page.clock.pauseAt(new Date("2026-01-05T10:00:01Z"));
    await page.getByRole("button", { name: ui["kit.toast.show"] }).click();
  };

  test("Toast stays at least 5 s and pauses on focus", async ({ page }) => {
    await showToast(page);
    const toast = page.getByText(ui["kit.toast.text"]);
    await expect(toast).toBeVisible();
    await page.clock.runFor(3000);
    await toast.focus();
    await page.clock.runFor(10_000);
    await expect(toast).toBeVisible();
    await toast.blur();
    await page.clock.runFor(1900);
    await expect(toast).toBeVisible();
    await page.clock.runFor(200);
    await expect(toast).toBeHidden();
  });

  test("Toast stays at least 5 s and pauses on hover", async ({ page }) => {
    await showToast(page);
    const toast = page.getByText(ui["kit.toast.text"]);
    await expect(toast).toBeVisible();
    await page.clock.runFor(4900);
    await expect(toast).toBeVisible();
    await toast.hover();
    await page.clock.runFor(10_000);
    await expect(toast).toBeVisible();
    await page.mouse.move(0, 0);
    await page.clock.runFor(200);
    await expect(toast).toBeHidden();
  });
});
