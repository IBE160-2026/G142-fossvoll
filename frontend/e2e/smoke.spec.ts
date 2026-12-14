import { expect } from "@playwright/test";
import { test } from "./fixtures";

test("Hjem loads in bokmål with its title", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "nb");
  await expect(page).toHaveTitle("Hjem – RepRoute");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("health answers through the same origin, with the database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", db: "ok", revision: expect.any(String) });
});
