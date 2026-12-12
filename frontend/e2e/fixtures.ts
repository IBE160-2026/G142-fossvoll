// The `test` every spec but `onboarding.spec.ts` uses. A fresh install now starts in
// onboarding (Story 2.1), so `page.goto` of an app route clicks through it (the interim
// placeholder steps seed the temporary plan "Helkropp A/B" at the end), then the spec starts
// from Hjem as before. A device that is already onboarded is left alone.
import { expect, test as base, type Page } from "@playwright/test";
import ui from "../../content/ui.nb.json" with { type: "json" };

/** Whether this device has finished onboarding (read straight from IndexedDB). */
const onboarded = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<boolean>((resolve, reject) => {
        const open = indexedDB.open("reproute");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const idb = open.result;
          const names = Array.from(idb.objectStoreNames);
          if (!names.includes("deviceSettings") || !names.includes("userSettings")) {
            idb.close();
            resolve(false);
            return;
          }
          const tx = idb.transaction(["deviceSettings", "userSettings"], "readonly");
          const flag = tx.objectStore("deviceSettings").get("onboardingCompleted");
          const settings = tx.objectStore("userSettings").get("user-settings");
          tx.oncomplete = () => {
            idb.close();
            resolve(flag.result?.value === true || Boolean(settings.result?.activeSplitId));
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

/** Leaves onboarding the way a User does: an email, then NESTE through every step. */
export async function finishOnboarding(page: Page) {
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByLabel(ui["onboarding.account.email"]).fill("john@example.no");
  for (let step = 1; step <= 6; step++) {
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: ui[`onboarding.step.${step as 1}`],
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: ui["onboarding.next"], exact: true }).click();
  }
  await expect(page).not.toHaveURL(/\/onboarding$/);
}

export const test = base.extend({
  page: async ({ page }, run) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      await expect(page.locator("html")).toHaveAttribute("data-app-started", "true");
      if (await onboarded(page)) return response;
      // A fresh install: onboard through Hjem, then load the requested page as a first load.
      await goto("/");
      await finishOnboarding(page);
      return goto(url, options);
    };
    await run(page);
  },
});

export { expect };
