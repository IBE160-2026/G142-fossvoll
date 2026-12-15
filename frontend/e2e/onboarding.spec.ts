// Story 2.1: the onboarding frame and Step 1 Konto. Uses the plain Playwright `test` (not
// ./fixtures), because these specs are about a fresh install meeting onboarding.
import { expect, test, type Page } from "@playwright/test";
import buddyContent from "../../content/buddy.nb.json" with { type: "json" };
import equipmentContent from "../../content/equipment.nb.json" with { type: "json" };
import { deviceSetting } from "./account-flows";
import { answerGoals, answerReality, E2E_PASSWORD, fillAccount, mockRegister, pickHelkroppAndGoHome } from "./fixtures";
import { buddy, startButton } from "./room";
import { axeViolations, smallControls, ui } from "./views";

const PENDING_LINE = buddyContent.lines.find((l) => l.category === "account-pending")!.text;
const stepOf = (n: number) => ui["onboarding.step-of"].replace("{n}", String(n)).replace("{total}", "6");
const title = (name: string) => `${name} – ${ui["app.name"]}`;
const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const next = (page: Page) => page.getByRole("button", { name: ui["onboarding.next"], exact: true });
const back = (page: Page) => page.getByRole("button", { name: ui["a11y.back"], exact: true });
const email = (page: Page) => page.getByLabel(ui["onboarding.account.email"]);
const password = (page: Page) => page.getByLabel(ui["onboarding.account.password"]);
const tabs = (page: Page) => page.getByRole("navigation", { name: ui["tab.nav.label"] });

async function open(page: Page) {
  await mockRegister(page);
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
}

/** Every record count the plan stores hold, straight from IndexedDB. */
const counts = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ splits: number; workouts: number; outbox: string }>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction(["splits", "workouts", "outbox"], "readonly");
          const splits = tx.objectStore("splits").count();
          const workouts = tx.objectStore("workouts").count();
          const outbox = tx.objectStore("outbox").getAll();
          tx.oncomplete = () => {
            idb.close();
            resolve({
              splits: splits.result,
              workouts: workouts.result,
              outbox: JSON.stringify(outbox.result),
            });
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

async function toStep(page: Page, step: number) {
  await open(page);
  await fillAccount(page);
  for (let n = 1; n < step; n++) {
    if (n === 3) await answerGoals(page);
    if (n === 5) {
      // All "Nei": NESTE shows the warm result, the next NESTE moves on.
      await answerReality(page);
      await next(page).click();
    }
    await next(page).click();
  }
  await expect(heading(page, ui[`onboarding.step.${step as 3}`])).toBeVisible();
}

test.describe("onboarding frame", () => {
  test("a fresh install opens Step 1 full screen with no plan seeded", async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle(title(ui["onboarding.step.1"]));
    await expect(page.getByText(stepOf(1), { exact: true })).toBeVisible();
    await expect(tabs(page)).toHaveCount(0);
    await expect(back(page)).toHaveCount(0);
    await expect(page.getByRole("group", { name: ui["onboarding.account.legend"] })).toBeVisible();
    expect(await counts(page)).toMatchObject({ splits: 0, workouts: 0 });
  });

  test("other app routes also lead to onboarding", async ({ page }) => {
    for (const path of ["/plan", "/rom"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/onboarding$/);
      await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
    }
  });

  test("a valid email moves to Step 2: focus, title, one status, and no outbox entry", async ({ page }) => {
    await open(page);
    await fillAccount(page, "  john@example.no ");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await expect(page).toHaveTitle(title(ui["onboarding.step.2"]));
    await expect(page.getByText(stepOf(2), { exact: true })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(ui["onboarding.account.created"]);
    expect((await counts(page)).outbox).not.toContain("john@example.no");
  });

  test("a missing email focuses the field and shows the line", async ({ page }) => {
    await open(page);
    await next(page).click();
    await expect(email(page)).toBeFocused();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(ui["onboarding.account.missing"])).toBeVisible();
    await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
    // The line goes once the email is fixed.
    await email(page).fill("john@example.no");
    await expect(page.getByText(ui["onboarding.account.missing"])).toHaveCount(0);
  });

  test("an invalid email is flagged on blur, wired for screen readers", async ({ page }) => {
    await open(page);
    await email(page).fill("john@");
    await email(page).blur();
    const line = page.getByText(ui["onboarding.account.invalid"], {
      exact: true,
    });
    await expect(line).toBeVisible();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    await expect(email(page)).toHaveAttribute("aria-describedby", (await line.getAttribute("id")) ?? "");
    await next(page).click();
    await expect(email(page)).toBeFocused();
    await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
  });

  test("online: email and password fields (autocomplete tokens, paste allowed) and the caption", async ({ page }) => {
    await open(page);
    await expect(page.getByText(ui["onboarding.account.caption.online"], { exact: true })).toBeVisible();
    await expect(email(page)).toHaveAttribute("autocomplete", "email");
    await expect(password(page)).toHaveAttribute("type", "password");
    await expect(password(page)).toHaveAttribute("autocomplete", "new-password");
  });

  test("offline: the plain email field and the pending caption, no password", async ({ page, context }) => {
    await open(page);
    await context.setOffline(true);
    await expect(page.getByText(ui["onboarding.account.caption"], { exact: true })).toBeVisible();
    await expect(page.locator("input[type=password]")).toHaveCount(0);
    await context.setOffline(false);
  });

  test("a password that is missing or too short focuses the field and shows the line; nothing moves on", async ({ page }) => {
    await open(page);
    await email(page).fill("john@example.no");
    await next(page).click();
    await expect(password(page)).toBeFocused();
    await expect(page.getByText(ui["onboarding.account.password.missing"], { exact: true })).toBeVisible();
    await password(page).fill("short");
    await password(page).blur();
    await expect(page.getByText(ui["onboarding.account.password.short"], { exact: true })).toBeVisible();
    await expect(password(page)).toHaveAttribute("aria-invalid", "true");
    await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
  });

  test("the account is made: token kept on the device, the password stored nowhere", async ({ page }) => {
    await open(page);
    await fillAccount(page);
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    expect(await deviceSetting(page, "authToken")).toBe("e2e.fake.token");
    expect(await deviceSetting(page, "accountEmail")).toBe("john@example.no");
    expect(await deviceSetting(page, "pendingEmail")).toBe("");
    const stored = await page.evaluate(
      () =>
        new Promise<string>((resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const idb = open.result;
            const names = Array.from(idb.objectStoreNames);
            const tx = idb.transaction(names, "readonly");
            const all = names.map((n) => tx.objectStore(n).getAll());
            tx.oncomplete = () => {
              idb.close();
              resolve(JSON.stringify(all.map((r) => r.result)) + JSON.stringify(Object.entries(localStorage)));
            };
            tx.onerror = () => reject(tx.error);
          };
        }),
    );
    expect(stored).not.toContain(E2E_PASSWORD);
    expect((await counts(page)).outbox).not.toContain("e2e.fake.token");
  });

  test("an email that is taken: the line, \"Bruk en annen e-post\" clears it, and nothing is lost", async ({ page }) => {
    await open(page);
    await page.route("**/api/identity/register", (route) =>
      route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "email_taken", message: "This email is already in use." } }),
      }),
    );
    await fillAccount(page);
    await next(page).click();
    const line = page.getByText(ui["onboarding.account.taken"], { exact: true });
    await expect(line).toBeVisible();
    await expect(email(page)).toBeFocused();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
    expect(await deviceSetting(page, "authToken")).toBeNull();
    await page.getByRole("button", { name: ui["onboarding.account.other-email"], exact: true }).click();
    await expect(line).toHaveCount(0);
    await expect(email(page)).toHaveValue("");
    await expect(email(page)).toBeFocused();
  });

  test("a failed request keeps the pending account and goes on", async ({ page }) => {
    await open(page);
    await page.route("**/api/identity/register", (route) => route.abort("connectionfailed"));
    await fillAccount(page);
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await expect(page.getByRole("status")).toHaveText(PENDING_LINE);
    expect(await deviceSetting(page, "pendingEmail")).toBe("john@example.no");
    expect(await deviceSetting(page, "authToken")).toBeNull();
  });

  test("a server error is treated like offline too", async ({ page }) => {
    await open(page);
    await page.route("**/api/identity/register", (route) =>
      route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "x", message: "x" } }) }),
    );
    await fillAccount(page);
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    expect(await deviceSetting(page, "pendingEmail")).toBe("john@example.no");
  });

  test("too many attempts: the line once, then NESTE goes on with a pending account", async ({ page }) => {
    await open(page);
    let requests = 0;
    await page.route("**/api/identity/register", (route) => {
      requests++;
      return route.fulfill({
        status: 429,
        contentType: "application/json",
        headers: { "Retry-After": "3600" },
        body: JSON.stringify({ error: { code: "too_many_requests", message: "x" } }),
      });
    });
    await fillAccount(page);
    await next(page).click();
    const line = page.getByText(ui["account.limited"], { exact: true });
    await expect(line).toBeVisible();
    await expect(line).toBeFocused();
    await expect(heading(page, ui["onboarding.step.1"])).toBeVisible();
    expect(await deviceSetting(page, "pendingEmail")).toBeFalsy();
    expect(await axeViolations(page)).toEqual([]);

    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await expect(page.getByRole("status")).toHaveText(PENDING_LINE);
    expect(await deviceSetting(page, "pendingEmail")).toBe("john@example.no");
    expect(await deviceSetting(page, "authToken")).toBeNull();
    expect(requests).toBe(2);
  });

  test("Back keeps the answers; Step 1 has no Back", async ({ page }) => {
    await toStep(page, 3);
    await back(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await back(page).click();
    await expect(heading(page, ui["onboarding.step.1"])).toBeFocused();
    await expect(email(page)).toHaveValue("john@example.no");
    await expect(back(page)).toHaveCount(0);
  });

  test("a reload resumes at the same step with the email kept", async ({ page }) => {
    await toStep(page, 3);
    await page.reload();
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    await expect(page.getByText(stepOf(3), { exact: true })).toBeVisible();
    await expect(page).toHaveTitle(title(ui["onboarding.step.3"]));
    await page.goto("/");
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    await back(page).click();
    await back(page).click();
    await expect(email(page)).toHaveValue("john@example.no");
  });

  test("works offline", async ({ page, context }) => {
    await open(page);
    await context.setOffline(true);
    await email(page).fill("john@example.no");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeFocused();
    await context.setOffline(false);
  });

  test("the last step finishes onboarding: the chosen plan, Hjem, never shown again", async ({ page }) => {
    await toStep(page, 6);
    await pickHelkroppAndGoHome(page);
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByText(ui["hjem.next"].replace("{workout}", "Helkropp A"), {
        exact: true,
      }),
    ).toBeVisible();
    await expect(tabs(page)).toBeVisible();
    expect(await counts(page)).toMatchObject({ splits: 1, workouts: 2 });
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/$/);
    await page.reload();
    await expect(page).toHaveURL(/\/$/);
  });

  test("an install that already has a plan keeps Hjem", async ({ page }) => {
    await toStep(page, 6);
    await pickHelkroppAndGoHome(page);
    await expect(page).toHaveURL(/\/$/);
    // A device with a plan but no onboarding flag or step (an install from before Story 2.1).
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onsuccess = () => {
            const tx = open.result.transaction("deviceSettings", "readwrite");
            tx.objectStore("deviceSettings").delete("onboardingCompleted");
            tx.objectStore("deviceSettings").delete("onboardingStep");
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          };
        }),
    );
    await page.goto("/");
    await expect(page.getByRole("button", { name: new RegExp(ui["hjem.start"], "i") })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("onboarding accessibility", () => {
  test("Step 1 and a later step pass axe, with 44 px controls and no sideways scroll at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    await email(page).fill("john@");
    await email(page).blur();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await fillAccount(page);
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.2"])).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });
});

const optionName = (id: string) => ui[`onboarding.buddy.option.${id}` as "onboarding.buddy.option.fersken"];
const legendOf = (id: string) => ui[`onboarding.buddy.legend.${id}` as "onboarding.buddy.legend.skin"];
const swatch = (page: Page, legend: string, option: string, selected = false) =>
  page.getByRole("button", { name: `${legend}: ${option}${selected ? ", valgt" : ""}`, exact: true });
const nameField = (page: Page) => page.getByLabel(ui["onboarding.buddy.name.label"]);
const LAVENDEL_BASE = "rgb(220, 208, 245)";
const FERSKEN_BASE = "rgb(246, 180, 140)";

/** The computed fill of every path of the Buddy image (his look, frame by frame). */
const buddyFills = (page: Page) =>
  buddy(page)
    .first()
    .locator("path")
    .evaluateAll((paths) => paths.map((p) => `${getComputedStyle(p).fill}|${p.getAttribute("d")}`));

/** The saved BuddyLook row, UserSettings name and the outbox types, straight from IndexedDB. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ look: Record<string, unknown> | null; name: string | null; outbox: string[]; draft: unknown }>(
        (resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const idb = open.result;
            const tx = idb.transaction(["buddyLook", "userSettings", "outbox", "deviceSettings"], "readonly");
            const look = tx.objectStore("buddyLook").get("buddy-look");
            const settings = tx.objectStore("userSettings").get("user-settings");
            const outbox = tx.objectStore("outbox").getAll();
            const draft = tx.objectStore("deviceSettings").get("buddyLookDraft");
            tx.oncomplete = () => {
              idb.close();
              resolve({
                look: look.result ?? null,
                name: settings.result?.name ?? null,
                outbox: outbox.result.map((e: { type: string }) => e.type),
                draft: draft.result?.value ?? null,
              });
            };
            tx.onerror = () => reject(tx.error);
          };
        },
      ),
  );

test.describe("Step 2 Møt Buddy", () => {
  test("shows the preview, the groups with legends and a name field", async ({ page }) => {
    await toStep(page, 2);
    await expect(buddy(page)).toBeVisible();
    for (const id of ["skin", "hair-color", "hair-shape", "headband", "eyes", "cheeks", "moustache", "glasses", "legs", "shoes"]) {
      await expect(page.getByRole("group", { name: legendOf(id) })).toBeVisible();
    }
    await expect(page.getByRole("group", { name: ui["onboarding.buddy.name.legend"] })).toBeVisible();
    await expect(nameField(page)).toHaveAttribute("autocomplete", "given-name");
    // The account line from Step 1 stays.
    await expect(page.getByText(ui["onboarding.account.created"], { exact: true }).first()).toBeVisible();
    // Default look: Fersken is selected.
    await expect(swatch(page, legendOf("skin"), optionName("fersken"), true)).toBeVisible();
  });

  test("tapping an option recolors the preview at once and announces the state", async ({ page }) => {
    await toStep(page, 2);
    expect((await buddyFills(page)).some((f) => f.startsWith(FERSKEN_BASE))).toBe(true);
    await swatch(page, legendOf("skin"), optionName("lavendel")).click();
    await expect(swatch(page, legendOf("skin"), optionName("lavendel"), true)).toBeVisible();
    await expect(swatch(page, legendOf("skin"), optionName("fersken"))).toBeVisible();
    const fills = await buddyFills(page);
    expect(fills.some((f) => f.startsWith(LAVENDEL_BASE))).toBe(true);
    expect(fills.some((f) => f.startsWith(FERSKEN_BASE))).toBe(false);
    // Glasses add art without changing the rest.
    const before = fills.length;
    await swatch(page, legendOf("glasses"), optionName("on")).click();
    expect((await buddyFills(page)).length).toBeGreaterThan(before);
  });

  test("the preview is drawn at 6× (whole-number scale)", async ({ page }) => {
    await toStep(page, 2);
    const box = await buddy(page).boundingBox();
    expect(box?.width).toBe(144);
    expect(box?.height).toBe(192);
  });

  test("gender only changes which hair shapes come first", async ({ page }) => {
    await toStep(page, 2);
    const names = async () =>
      page
        .getByRole("group", { name: legendOf("hair-shape") })
        .getByRole("button")
        .evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
    const gutt = await names();
    expect(gutt[0]).toContain(optionName("kort"));
    const before = await buddyFills(page);
    await page.getByRole("radio", { name: optionName("jente"), exact: true }).click();
    const jente = await names();
    expect(jente[0]).toContain(optionName("bob"));
    expect(jente).toHaveLength(6);
    expect(new Set(jente.map((n) => n?.replace(", valgt", ""))).size).toBe(6);
    expect(await buddyFills(page)).toEqual(before);
  });

  test("untouched NESTE saves the default look; no name means no name written", async ({ page }) => {
    await toStep(page, 2);
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    const saved = await stored(page);
    expect(saved.look).toMatchObject({ skin: "fersken", hairColor: "brun", hairShape: "kort", headband: true, shoes: "korall" });
    expect(saved.name).toBeNull();
    expect(saved.outbox).toContain("BuddyLook");
  });

  test("a reload restores the draft and the name text; NESTE saves the name", async ({ page }) => {
    await toStep(page, 2);
    await swatch(page, legendOf("skin"), optionName("lavendel")).click();
    await swatch(page, legendOf("hair-color"), optionName("plomme")).click();
    await nameField(page).fill("John");
    // Nothing is in the outbox yet: the draft is device-local.
    expect((await stored(page)).outbox).not.toContain("BuddyLook");
    await page.reload();
    await expect(heading(page, ui["onboarding.step.2"])).toBeVisible();
    await expect(swatch(page, legendOf("skin"), optionName("lavendel"), true)).toBeVisible();
    await expect(swatch(page, legendOf("hair-color"), optionName("plomme"), true)).toBeVisible();
    await expect(nameField(page)).toHaveValue("John");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    const saved = await stored(page);
    expect(saved.look).toMatchObject({ skin: "lavendel", hairColor: "plomme" });
    expect(saved.name).toBe("John");
    // Back shows what was saved.
    await back(page).click();
    await expect(swatch(page, legendOf("skin"), optionName("lavendel"), true)).toBeVisible();
    await expect(nameField(page)).toHaveValue("John");
  });

  test("the same look and name show on Hjem and in the Gym Room", async ({ page }) => {
    await toStep(page, 2);
    await swatch(page, legendOf("skin"), optionName("lavendel")).click();
    await swatch(page, legendOf("hair-shape"), optionName("pigg")).click();
    await swatch(page, legendOf("glasses"), optionName("on")).click();
    await swatch(page, legendOf("legs"), optionName("sokker")).click();
    const previewFills = await buddyFills(page);
    await nameField(page).fill("John");
    for (let n = 2; n <= 5; n++) {
      if (n === 3) await answerGoals(page);
      if (n === 5) {
        await answerReality(page);
        await next(page).click();
      }
      await next(page).click();
    }
    await pickHelkroppAndGoHome(page);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(FIRST_WEEK, { exact: true })).toBeVisible();
    // Hjem draws idle (3 frames); the preview waves (cheer): compare the shared look, not frames.
    const hjemFills = await buddyFills(page);
    expect(hjemFills.some((f) => f.startsWith(LAVENDEL_BASE))).toBe(true);
    expect(previewFills.some((f) => f.startsWith(LAVENDEL_BASE))).toBe(true);
    await startButton(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    await expect(buddy(page).first()).toBeVisible();
    const roomFills = await buddyFills(page);
    expect(roomFills.some((f) => f.startsWith(LAVENDEL_BASE))).toBe(true);
    expect(roomFills.length).toBeGreaterThan(10);
  });

  test("an existing install with no BuddyLook row shows the default look", async ({ page }) => {
    await toStep(page, 6);
    await pickHelkroppAndGoHome(page);
    await expect(page).toHaveURL(/\/$/);
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onsuccess = () => {
            const tx = open.result.transaction("buddyLook", "readwrite");
            tx.objectStore("buddyLook").clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          };
        }),
    );
    await page.reload();
    await expect(buddy(page)).toBeVisible();
    expect((await buddyFills(page)).some((f) => f.startsWith(FERSKEN_BASE))).toBe(true);
  });

  test("passes axe with 44 px controls at 320 px, and at 200 % text without sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await toStep(page, 2);
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });
});

// A fresh install is in its first Week: Hjem's Speech box shows the first-week line.
const FIRST_WEEK = buddyContent.lines.find((l) => l.category === "first-week")!.text;

const GOALS_LINE = buddyContent.lines.find((l) => l.category === "goals-intro")!.text;
const goalsUi = (key: string) => ui[`onboarding.goals.${key}` as "onboarding.goals.later"];
const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const chip = (page: Page, id: string) => page.getByRole("button", { name: goalsUi(`focus.${id}`), exact: true });
const weekly = (page: Page) => page.getByRole("spinbutton", { name: goalsUi("weekly.label") });
const more = (page: Page) => page.getByRole("button", { name: goalsUi("weekly.increase"), exact: true });
const line = (page: Page, group: string) => page.getByText(goalsUi(`missing.${group}`), { exact: true });

/** The stored GoalChange events and the outbox types, straight from IndexedDB. */
const goalEvents = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ events: { data: Record<string, unknown>; occurredAt: string }[]; outbox: string[] }>(
        (resolve, reject) => {
          const open = indexedDB.open("reproute");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const idb = open.result;
            const tx = idb.transaction(["events", "outbox"], "readonly");
            const events = tx.objectStore("events").getAll();
            const outbox = tx.objectStore("outbox").getAll();
            tx.oncomplete = () => {
              idb.close();
              resolve({
                events: events.result.filter((e: { type: string }) => e.type === "GoalChange"),
                outbox: outbox.result.map((e: { type: string }) => e.type),
              });
            };
            tx.onerror = () => reject(tx.error);
          };
        },
      ),
  );

test.describe("Step 3 Dine mål", () => {
  test("shows the four groups, the strip, the Buddy line and the reassurance", async ({ page }) => {
    await toStep(page, 3);
    for (const id of ["experience", "objective", "focus", "weekly"]) {
      await expect(page.getByRole("group", { name: goalsUi(`${id}.legend`) })).toBeVisible();
    }
    await expect(page.getByText(GOALS_LINE, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(goalsUi("later"), { exact: true })).toBeVisible();
    await expect(page.getByRole("img", { name: "0 av 7 dager" })).toBeVisible();
    await expect(weekly(page)).toHaveValue("");
    for (const id of ["bein", "rygg", "bryst", "mage", "skuldre", "armer", "hele-kroppen"]) {
      await expect(chip(page, id)).toHaveAttribute("aria-pressed", "false");
    }
    await expect(next(page)).toBeEnabled();
  });

  test("nothing set: NESTE focuses Erfaring, shows its line and writes nothing", async ({ page }) => {
    await toStep(page, 3);
    await next(page).click();
    await expect(radio(page, goalsUi("experience.helt-ny"))).toBeFocused();
    await expect(line(page, "experience")).toBeVisible();
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    expect((await goalEvents(page)).events).toHaveLength(0);
    // The line clears when answered.
    await radio(page, goalsUi("experience.helt-ny")).click();
    await expect(line(page, "experience")).toHaveCount(0);
  });

  test("goes group by group: Mål, Fokus, Økter", async ({ page }) => {
    await toStep(page, 3);
    await radio(page, goalsUi("experience.litt")).click();
    await next(page).click();
    await expect(radio(page, goalsUi("objective.bli-sterkere"))).toBeFocused();
    await expect(line(page, "objective")).toBeVisible();
    await radio(page, goalsUi("objective.bygge-muskler")).click();
    await next(page).click();
    await expect(chip(page, "bein")).toBeFocused();
    await expect(line(page, "focus")).toBeVisible();
    await chip(page, "bein").click();
    await expect(chip(page, "bein")).toHaveAttribute("aria-pressed", "true");
    await expect(line(page, "focus")).toHaveCount(0);
    await next(page).click();
    await expect(weekly(page)).toBeFocused();
    await expect(weekly(page)).toHaveAttribute("aria-invalid", "true");
    await expect(line(page, "weeklyGoal")).toBeVisible();
    expect((await goalEvents(page)).events).toHaveLength(0);
  });

  test("untoggling the last chip is unanswered again", async ({ page }) => {
    await toStep(page, 3);
    await answerGoals(page);
    await chip(page, "bein").click();
    await chip(page, "rygg").click();
    await next(page).click();
    await expect(chip(page, "bein")).toBeFocused();
    await expect(line(page, "focus")).toBeVisible();
  });

  test("the stepper starts at 1 and the strip follows it", async ({ page }) => {
    await toStep(page, 3);
    await more(page).click();
    await expect(weekly(page)).toHaveValue("1");
    await expect(page.getByRole("img", { name: "1 av 7 dager" })).toBeVisible();
    for (let n = 0; n < 8; n++) await more(page).click();
    await expect(weekly(page)).toHaveValue("7");
    await expect(page.getByRole("img", { name: "7 av 7 dager" })).toBeVisible();
  });

  test("all set: one GoalChange with the current ISO Week and an outbox entry, then Step 4", async ({ page }) => {
    await toStep(page, 3);
    await answerGoals(page);
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.4"])).toBeFocused();
    const { events, outbox } = await goalEvents(page);
    expect(events).toHaveLength(1);
    expect(events[0].data).toMatchObject({
      experience: "helt-ny",
      objective: "bygge-muskler",
      focus: ["bein", "rygg"],
      weeklyGoal: 3,
    });
    expect(events[0].data.effectiveFromWeek).toMatch(/^\d{4}-W\d{2}$/);
    expect(outbox.filter((t) => t === "GoalChange")).toHaveLength(1);
  });

  test("a reload keeps the draft; Back from Step 4 restores the answers; NESTE again appends", async ({ page }) => {
    await toStep(page, 3);
    await radio(page, goalsUi("objective.ga-ned-i-vekt")).click();
    await chip(page, "mage").click();
    await more(page).click();
    // The draft write is async: let it land before the reload can cancel it.
    await expect.poll(async () => ((await deviceSetting(page, "goalsDraft")) as { weeklyGoal?: number } | null)?.weeklyGoal).toBe(1);
    await page.reload();
    await expect(heading(page, ui["onboarding.step.3"])).toBeVisible();
    await expect(radio(page, goalsUi("objective.ga-ned-i-vekt"))).toHaveAttribute("aria-checked", "true");
    await expect(chip(page, "mage")).toHaveAttribute("aria-pressed", "true");
    await expect(weekly(page)).toHaveValue("1");
    await radio(page, goalsUi("experience.mye")).click();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.4"])).toBeVisible();
    await back(page).click();
    await expect(radio(page, goalsUi("experience.mye"))).toHaveAttribute("aria-checked", "true");
    await expect(chip(page, "mage")).toHaveAttribute("aria-pressed", "true");
    await expect(weekly(page)).toHaveValue("1");
    await more(page).click();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.4"])).toBeVisible();
    const { events } = await goalEvents(page);
    expect(events).toHaveLength(2);
    expect(events[1].data.weeklyGoal).toBe(2);
  });

  test("works offline", async ({ page, context }) => {
    await toStep(page, 3);
    await context.setOffline(true);
    await answerGoals(page);
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.4"])).toBeVisible();
    await context.setOffline(false);
  });

  test("passes axe with 44 px controls at 320 px, and at 200 % text without sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await toStep(page, 3);
    await next(page).click();
    await expect(line(page, "experience")).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await answerGoals(page);
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });
});

const EQUIPMENT_LINE = buddyContent.lines.find((l) => l.category === "equipment-intro")!.text;
const equipmentChip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const skip = (page: Page) => page.getByRole("button", { name: ui["onboarding.equipment.skip"], exact: true });
const BENCH = equipmentContent.equipment[0];
const RACK = equipmentContent.equipment[1];

test.describe("Step 4 Utstyr", () => {
  test("shows the five chips off, NESTE, Hopp over and the reassurance", async ({ page }) => {
    await toStep(page, 4);
    await expect(page.getByText(EQUIPMENT_LINE)).toBeVisible();
    await expect(page.getByRole("group", { name: ui["onboarding.equipment.legend"] })).toBeVisible();
    for (const e of equipmentContent.equipment) {
      await expect(equipmentChip(page, e.name)).toHaveAttribute("aria-pressed", "false");
    }
    await expect(next(page)).toBeEnabled();
    await expect(skip(page)).toBeEnabled();
    await expect(page.getByText(ui["onboarding.equipment.later"], { exact: true })).toBeVisible();
  });

  test("two ticks and NESTE: one GoalChange with the ids, the goal answers and an outbox entry", async ({ page }) => {
    await toStep(page, 4);
    await equipmentChip(page, BENCH.name).click();
    await equipmentChip(page, RACK.name).click();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.5"])).toBeFocused();
    const { events, outbox } = await goalEvents(page);
    expect(events).toHaveLength(2);
    expect(events[1].data).toMatchObject({ weeklyGoal: 3, equipment: [BENCH.id, RACK.id] });
    expect(outbox.filter((t) => t === "GoalChange")).toHaveLength(2);
  });

  test("Hopp over with no prior equipment writes nothing; so does NESTE with none ticked", async ({ page }) => {
    await toStep(page, 4);
    await skip(page).click();
    await expect(heading(page, ui["onboarding.step.5"])).toBeVisible();
    expect((await goalEvents(page)).events).toHaveLength(1);
    await back(page).click();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.5"])).toBeVisible();
    expect((await goalEvents(page)).events).toHaveLength(1);
  });

  test("a reload keeps the ticks; Back restores them; the same set writes nothing more", async ({ page }) => {
    await toStep(page, 4);
    await equipmentChip(page, RACK.name).click();
    // The draft write is async: let it land before the reload can cancel it.
    await expect.poll(async () => (await deviceSetting(page, "equipmentDraft")) as string[] | null).toHaveLength(1);
    await page.reload();
    await expect(heading(page, ui["onboarding.step.4"])).toBeVisible();
    await expect(equipmentChip(page, RACK.name)).toHaveAttribute("aria-pressed", "true");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.5"])).toBeVisible();
    await back(page).click();
    await expect(equipmentChip(page, RACK.name)).toHaveAttribute("aria-pressed", "true");
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.5"])).toBeVisible();
    expect((await goalEvents(page)).events).toHaveLength(2);
  });

  test("clearing after ticking appends a GoalChange without equipment", async ({ page }) => {
    await toStep(page, 4);
    await equipmentChip(page, BENCH.name).click();
    await next(page).click();
    await back(page).click();
    await skip(page).click();
    await expect(heading(page, ui["onboarding.step.5"])).toBeVisible();
    const { events } = await goalEvents(page);
    expect(events).toHaveLength(3);
    expect(events[2].data).not.toHaveProperty("equipment");
    expect(events[2].data.weeklyGoal).toBe(3);
  });

  test("Step 3 again keeps the equipment on the new GoalChange", async ({ page }) => {
    await toStep(page, 4);
    await equipmentChip(page, BENCH.name).click();
    await next(page).click();
    await back(page).click();
    await back(page).click();
    await more(page).click();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.4"])).toBeVisible();
    const { events } = await goalEvents(page);
    expect(events).toHaveLength(3);
    expect(events[2].data.equipment).toEqual([BENCH.id]);
  });

  test("passes axe with 44 px controls at 320 px, and at 200 % text without sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await toStep(page, 4);
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });
});

const REALITY_Q = (id: string) => ui[`onboarding.reality.question.${id}` as "onboarding.reality.question.jobb"];
const REALITY_LEGEND = (id: string) => ui[`onboarding.reality.legend.${id}` as "onboarding.reality.legend.jobb"];
const realityGroup = (page: Page, id: string) => page.getByRole("group", { name: REALITY_LEGEND(id), exact: true });
const realityRadio = (page: Page, id: string, yes: boolean) =>
  realityGroup(page, id).getByRole("radio", { name: yes ? ui["onboarding.reality.yes"] : ui["onboarding.reality.no"], exact: true });
const speech = (page: Page, text: string) => page.locator(".type-speech").filter({ hasText: text });
/** Waits until the Step 5 draft is stored, so a reload cannot race the write. */
const draftStored = (page: Page, key: string, question: string) =>
  expect
    .poll(() =>
      page.evaluate(
        ([k, q]) =>
          new Promise<boolean>((resolve) => {
            const open = indexedDB.open("reproute");
            open.onsuccess = () => {
              const req = open.result.transaction("deviceSettings", "readonly").objectStore("deviceSettings").get(k);
              req.onsuccess = () => {
                open.result.close();
                resolve(req.result?.value?.[q] === true);
              };
            };
          }),
        [key, question],
      ),
    )
    .toBe(true);
const CONFLICT = buddyContent.lines.find((l) => l.category === "reality-conflict")!.text;
const OK_LINE = buddyContent.lines.find((l) => l.category === "reality-ok")!.text;
const accept = (page: Page, max: number) =>
  page.getByRole("button", { name: ui["onboarding.reality.accept"].replace("{max}", String(max)), exact: true });
const keep = (page: Page, goal: number) =>
  page.getByRole("button", { name: ui["onboarding.reality.keep"].replace("{goal}", String(goal)), exact: true });

/** Goal 5 on the goals step, then Step 5 (the helper walks goal 3 by default). */
async function toReality(page: Page, goal = 3) {
  await open(page);
  await fillAccount(page);
  await next(page).click();
  await next(page).click();
  await answerGoals(page);
  const more = page.getByRole("button", { name: ui["onboarding.goals.weekly.increase"], exact: true });
  for (let n = 3; n < goal; n++) await more.click();
  await next(page).click();
  await next(page).click();
  await expect(heading(page, ui["onboarding.step.5"])).toBeVisible();
}

test.describe("Step 5 Hverdagen din", () => {
  test("shows Buddy's first question with an unselected Ja/Nei, one question at a time", async ({ page }) => {
    await toReality(page);
    await expect(speech(page, REALITY_Q("jobb"))).toBeVisible();
    await expect(realityRadio(page, "jobb", true)).toHaveAttribute("aria-checked", "false");
    await expect(realityRadio(page, "jobb", false)).toHaveAttribute("aria-checked", "false");
    await expect(realityGroup(page, "travle-helger")).toHaveCount(0);
    await expect(next(page)).toBeEnabled();
    await realityRadio(page, "jobb", false).click();
    await expect(realityRadio(page, "travle-helger", true)).toBeFocused();
    await expect(speech(page, REALITY_Q("travle-helger"))).toBeVisible();
  });

  test("NESTE with answers missing focuses the first unanswered question with a ! line", async ({ page }) => {
    await toReality(page);
    await realityRadio(page, "jobb", false).click();
    await realityRadio(page, "travle-helger", true).click();
    await realityRadio(page, "barn", true).focus();
    await next(page).click();
    await expect(realityRadio(page, "barn", true)).toBeFocused();
    await expect(page.getByText(ui["onboarding.reality.missing"], { exact: true })).toBeVisible();
  });

  test("conflict, accept: a GoalChange with weeklyGoal 4 and an outbox entry, then Step 6", async ({ page }) => {
    await toReality(page, 5);
    await realityRadio(page, "jobb", false).click();
    await realityRadio(page, "travle-helger", true).click();
    await realityRadio(page, "barn", true).click();
    await realityRadio(page, "skole", false).click();
    await next(page).click();
    await expect(page.getByText(`${REALITY_LEGEND("travle-helger")}? ${CONFLICT.replace("{max}", "4")}`, { exact: true })).toBeVisible();
    await accept(page, 4).click();
    await expect(heading(page, ui["onboarding.step.6"])).toBeFocused();
    const { events, outbox } = await goalEvents(page);
    expect(events).toHaveLength(2);
    expect(events[1].data).toMatchObject({ weeklyGoal: 4 });
    expect(outbox.filter((t) => t === "GoalChange")).toHaveLength(2);
  });

  test("conflict, keep: nothing written, Step 6; Back restores the answers", async ({ page }) => {
    await toReality(page, 5);
    await realityRadio(page, "jobb", false).click();
    await realityRadio(page, "travle-helger", true).click();
    await realityRadio(page, "barn", true).click();
    await realityRadio(page, "skole", false).click();
    await next(page).click();
    await keep(page, 5).click();
    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    expect((await goalEvents(page)).events).toHaveLength(1);
    await back(page).click();
    await expect(realityRadio(page, "travle-helger", true)).toHaveAttribute("aria-checked", "true");
    await expect(realityRadio(page, "skole", false)).toHaveAttribute("aria-checked", "true");
  });

  test("no conflict: a warm line, NESTE to Step 6, nothing written; a reload restores the answers", async ({ page }) => {
    await toReality(page, 3);
    await realityRadio(page, "jobb", false).click();
    await realityRadio(page, "travle-helger", true).click();
    await draftStored(page, "realityDraft", "travle-helger");
    await page.reload();
    await expect(realityRadio(page, "travle-helger", true)).toHaveAttribute("aria-checked", "true");
    await realityRadio(page, "barn", true).click();
    await realityRadio(page, "skole", false).click();
    await next(page).click();
    await expect(page.getByText(OK_LINE, { exact: true })).toBeVisible();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    expect((await goalEvents(page)).events).toHaveLength(1);
  });

  test("works offline", async ({ page, context }) => {
    await toReality(page, 5);
    await context.setOffline(true);
    await answerReality(page, ["barn", "travle-helger"]);
    await next(page).click();
    await accept(page, 4).click();
    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    await context.setOffline(false);
  });

  test("passes axe with 44 px controls at 320 px, and at 200 % text without sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await toReality(page, 5);
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await answerReality(page, ["barn", "travle-helger"]);
    await next(page).click();
    await expect(accept(page, 4)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });
});

// Story 2.6: Step 6 Velg plan.
const plan = {
  thinking: (page: Page) => page.getByTestId("thinking"),
  velg: (page: Page, split: string) => page.getByRole("button", { name: `Velg ${split}`, exact: true }),
  home: (page: Page) => page.getByRole("button", { name: ui["onboarding.plan.home"], exact: true }),
  start: (page: Page) => page.getByRole("button", { name: ui["hjem.start"], exact: true }),
  remove: (page: Page, exercise: string, workout: string) =>
    page.getByRole("button", { name: `Fjern ${exercise} fra ${workout}`, exact: true }),
  add: (page: Page, workout: string) => page.getByRole("button", { name: `Legg til øvelse i ${workout}`, exact: true }),
};

/** Every row of an IndexedDB store, straight from the database. */
type Row = { [key: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const rows = (page: Page, store: string) =>
  page.evaluate(
    (name) =>
      new Promise<Row[]>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const tx = idb.transaction([name], "readonly");
          const all = tx.objectStore(name).getAll();
          tx.oncomplete = () => {
            idb.close();
            resolve(all.result);
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    store,
  );

const workoutRows = async (page: Page) =>
  (await rows(page, "workouts")).sort((a, b) => a.position - b.position);

test.describe("Step 6 Velg plan", () => {
  test("Buddy thinks first (announced once, cards hidden), then 2–3 cards; focus on the first Velg", async ({ page }) => {
    await toStep(page, 6);
    // Step 6 has just opened (its heading is up): the cards must wait out the 1.2 s minimum.
    const started = Date.now();
    await expect(plan.thinking(page)).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(ui["onboarding.plan.thinking"]);
    await expect(page.getByRole("button", { name: ui["onboarding.plan.choose"] })).toHaveCount(0);
    await expect(plan.velg(page, "Push/Pull/Bein")).toBeVisible();
    expect(Date.now() - started).toBeGreaterThan(1100);
    await expect(plan.thinking(page)).toHaveCount(0);
    await expect(plan.velg(page, "Push/Pull/Bein")).toBeFocused();
    const cards = page.getByRole("region");
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    expect(await cards.count()).toBeLessThanOrEqual(3);
    // Goal 3: the 3-a-week Split first, with its Workout list.
    const first = page.getByRole("region", { name: "Push/Pull/Bein" });
    await expect(first.getByText("3 økter i uka", { exact: true })).toBeVisible();
    await expect(first.getByRole("listitem").filter({ hasText: /^(Push|Pull|Bein)$/ })).toHaveCount(3);
    // Nothing is written before Velg.
    expect(await counts(page)).toMatchObject({ splits: 0, workouts: 0 });
  });

  test("the stored goal shapes the options: Weekly Goal 2 puts a 2-Workout Split first, not Push/Pull/Bein", async ({ page }) => {
    await toStep(page, 3);
    await page.getByRole("radio", { name: ui["onboarding.goals.experience.helt-ny"], exact: true }).click();
    await page.getByRole("radio", { name: ui["onboarding.goals.objective.bygge-muskler"], exact: true }).click();
    await page.getByRole("button", { name: ui["onboarding.goals.focus.bein"], exact: true }).click();
    const more = page.getByRole("button", { name: ui["onboarding.goals.weekly.increase"], exact: true });
    for (let n = 0; n < 2; n++) await more.click();
    await next(page).click();
    await next(page).click();
    await answerReality(page);
    await next(page).click();
    await next(page).click();
    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    const cards = page.getByRole("region");
    await expect(cards.first()).toBeVisible();
    const first = await cards.first().getByRole("heading", { level: 2 }).textContent();
    expect(["Helkropp A/B", "Overkropp/Underkropp"]).toContain(first);
    await expect(cards.first().getByText("2 økter i uka", { exact: true })).toBeVisible();
  });

  test("works offline", async ({ page, context }) => {
    await toStep(page, 6);
    await context.setOffline(true);
    await expect(plan.velg(page, "Helkropp A/B")).toBeVisible();
    await plan.velg(page, "Helkropp A/B").click();
    await expect(plan.start(page)).toBeVisible();
    await context.setOffline(false);
  });

  test("Velg writes the Split, its Workouts, SplitChosen and activeSplitId, and shows the edit view", async ({ page }) => {
    await toStep(page, 6);
    await plan.velg(page, "Push/Pull/Bein").click();
    await expect(page.getByRole("heading", { level: 2, name: "Din plan: Push/Pull/Bein" })).toBeFocused();
    await expect(plan.start(page)).toBeVisible();
    await expect(plan.home(page)).toBeVisible();
    expect(await counts(page)).toMatchObject({ splits: 1, workouts: 3 });
    const chosen = (await rows(page, "events")).filter((e) => e.type === "SplitChosen");
    expect(chosen).toHaveLength(1);
    expect(chosen[0].data.templateId).toBe("split.push-pull-legs");
    const settings = (await rows(page, "userSettings"))[0];
    expect(settings.activeSplitId).toBe(chosen[0].data.splitId);
    expect((await workoutRows(page)).map((w) => w.templateId)).toEqual(["workout.push", "workout.pull", "workout.legs"]);
    // Still onboarding: no tab bar.
    await expect(tabs(page)).toHaveCount(0);
  });

  test("a reload after Velg resumes the edit view, with no new thinking", async ({ page }) => {
    await toStep(page, 6);
    await plan.velg(page, "Helkropp A/B").click();
    await expect(plan.start(page)).toBeVisible();
    // Velg is final here: no Back out of the edit view.
    await expect(page.getByRole("button", { name: ui["a11y.back"], exact: true })).toHaveCount(0);
    await page.reload();
    await expect(heading(page, ui["onboarding.step.6"])).toBeVisible();
    await expect(plan.start(page)).toBeVisible();
    await expect(plan.thinking(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/onboarding$/);
  });

  test("remove asks first; Behold keeps; Ta bort writes the Workout; the last Exercise has no Fjern", async ({ page }) => {
    await toStep(page, 6);
    await plan.velg(page, "Push/Pull/Bein").click();
    await expect(plan.start(page)).toBeVisible();
    const before = (await workoutRows(page))[0];
    expect(before.exercises).toHaveLength(5);

    await plan.remove(page, "Benkpress", "Push").click();
    const dialog = page.getByRole("dialog", { name: "Ta bort Benkpress?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: ui["onboarding.plan.remove.keep"], exact: true }).click();
    await expect(dialog).toBeHidden();
    expect((await workoutRows(page))[0].exercises).toHaveLength(5);

    await plan.remove(page, "Benkpress", "Push").click();
    await page.getByRole("dialog", { name: "Ta bort Benkpress?" }).getByRole("button", { name: ui["onboarding.plan.remove.confirm"], exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Benkpress er tatt bort fra Push.");
    await expect.poll(async () => (await workoutRows(page))[0].exercises.length).toBe(4);
    expect((await workoutRows(page))[0].exercises.map((e: { exerciseId: string }) => e.exerciseId)).not.toContain("exercise.bench-press-barbell");

    // Down to one Exercise: no Fjern on it.
    for (const exercise of ["Skulderpress", "Skråpress med manualer", "Sideløft"]) {
      await plan.remove(page, exercise, "Push").click();
      await page.getByRole("dialog").getByRole("button", { name: ui["onboarding.plan.remove.confirm"], exact: true }).click();
      await expect(plan.remove(page, exercise, "Push")).toHaveCount(0);
    }
    await expect.poll(async () => (await workoutRows(page))[0].exercises.length).toBe(1);
    await expect(page.getByRole("button", { name: /^Fjern .* fra Push$/ })).toHaveCount(0);
  });

  test("Legg til lists eligible Exercises not already in the Workout; adding writes 3 planned Sets", async ({ page }) => {
    await toStep(page, 6);
    await plan.velg(page, "Push/Pull/Bein").click();
    await expect(plan.start(page)).toBeVisible();
    await plan.add(page, "Push").click();
    const group = page.getByRole("group", { name: "Legg til i Push" });
    await expect(group.getByRole("button", { name: "Legg til Benkpress", exact: true })).toHaveCount(0);
    await group.getByRole("button", { name: "Legg til Kabelflyes", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Kabelflyes er lagt til i Push.");
    await expect(group).toHaveCount(0);
    await expect(plan.add(page, "Push")).toBeFocused();
    await expect.poll(async () => (await workoutRows(page))[0].exercises.length).toBe(6);
    expect((await workoutRows(page))[0].exercises.at(-1)).toEqual({ exerciseId: "exercise.fly-cable", plannedSets: 3 });
    const outbox = await rows(page, "outbox");
    expect(outbox.filter((e) => e.type === "Workout").length).toBeGreaterThanOrEqual(4);
  });

  test("only dumbbells ticked: every Exercise on the cards' Workouts is on the Manualstativ", async ({ page }) => {
    await toStep(page, 4);
    await page.getByRole("button", { name: "Manualstativ", exact: true }).click();
    await next(page).click();
    await answerReality(page);
    await next(page).click();
    await next(page).click();
    await expect(plan.velg(page, "Push/Pull/Bein")).toBeVisible();
    await plan.velg(page, "Push/Pull/Bein").click();
    await expect(plan.start(page)).toBeVisible();
    for (const w of await workoutRows(page)) {
      expect(w.exercises.length).toBeGreaterThan(0);
      for (const e of w.exercises) expect(e.exerciseId).toMatch(/dumbbell$/);
    }
  });

  test("START ØKT starts a Session on Workout 1, opens the Gym Room and onboarding never shows again", async ({ page }) => {
    await toStep(page, 6);
    await plan.velg(page, "Helkropp A/B").click();
    await plan.start(page).click();
    await expect(page).toHaveURL(/\/rom$/);
    const started = (await rows(page, "events")).filter((e) => e.type === "SessionStarted");
    expect(started).toHaveLength(1);
    const first = (await workoutRows(page))[0];
    expect(started[0].data.workoutId).toBe(first.id);
    await page.goto("/onboarding");
    await expect(page).not.toHaveURL(/\/onboarding$/);
    await page.reload();
    await expect(page).not.toHaveURL(/\/onboarding$/);
  });

  test("Til Hjem completes onboarding and shows Hjem with the next Workout", async ({ page }) => {
    await toStep(page, 6);
    await plan.velg(page, "Helkropp A/B").click();
    await plan.home(page).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(ui["hjem.next"].replace("{workout}", "Helkropp A"), { exact: true })).toBeVisible();
    expect((await rows(page, "events")).filter((e) => e.type === "SessionStarted")).toHaveLength(0);
  });

  test("passes axe with 44 px controls at 320 px on thinking, cards and the edit view; no sideways scroll at 200 % text", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await toStep(page, 6);
    await expect(plan.thinking(page)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await expect(plan.velg(page, "Push/Pull/Bein")).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await plan.velg(page, "Push/Pull/Bein").click();
    await expect(plan.start(page)).toBeVisible();
    await plan.add(page, "Push").click();
    expect(await axeViolations(page)).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const sideways = await page.evaluate(() => {
      window.scrollTo(10_000, window.scrollY);
      return window.scrollX > 0;
    });
    expect(sideways).toBe(false);
  });
});
