import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadAccount } from "@/data/account";
import { getDeviceSetting } from "@/data/device-settings";
import { saveEmail } from "@/data/onboarding";
import { withEmptyDb } from "@/data/test-db";
import { createAccount } from "./create-account";

withEmptyDb();
afterEach(() => vi.unstubAllGlobals());

const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

describe("createAccount", () => {
  it("stores the token and email, clears the pending email and moves onboarding on", async () => {
    await saveEmail("john@example.no");
    answer(201, { token: "jwt", user: { id: "1", email: "john@example.no" } });
    expect(await createAccount("john@example.no", "12345678", 2)).toBe("created");
    expect(await loadAccount()).toEqual({ state: "account", email: "john@example.no", expired: false, dismissed: false });
    expect(await getDeviceSetting("onboardingStep")).toBe(2);
  });

  it("never stores the password", async () => {
    answer(201, { token: "jwt", user: { id: "1", email: "john@example.no" } });
    await createAccount("john@example.no", "my-secret-password");
    const rows = await (await import("@/data/db")).db.deviceSettings.toArray();
    expect(JSON.stringify(rows)).not.toContain("my-secret-password");
  });

  it("email_taken stores nothing and keeps the pending account", async () => {
    await saveEmail("john@example.no");
    answer(409, { error: { code: "email_taken", message: "in use" } });
    expect(await createAccount("john@example.no", "12345678", 2)).toBe("taken");
    expect(await loadAccount()).toEqual({ state: "pending", email: "john@example.no" });
    expect(await getDeviceSetting("onboardingStep")).toBe(2);
  });

  it("too many requests stores nothing and keeps the pending account", async () => {
    await saveEmail("john@example.no");
    answer(429, { error: { code: "too_many_requests", message: "x" } });
    expect(await createAccount("john@example.no", "12345678", 2)).toBe("limited");
    expect(await loadAccount()).toEqual({ state: "pending", email: "john@example.no" });
  });

  it("a validation error from the server stores nothing", async () => {
    answer(422, { error: { code: "validation_error", message: "bad" } });
    expect(await createAccount("john@example.no", "12345678")).toBe("invalid");
    expect(await loadAccount()).toEqual({ state: "none" });
  });

  it.each([
    ["no connection", () => vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("x"))))],
    ["a server error", () => answer(500, { error: { code: "internal_error", message: "x" } })],
  ])("%s is unavailable and keeps the pending account", async (_name, setup) => {
    await saveEmail("john@example.no");
    setup();
    expect(await createAccount("john@example.no", "12345678", 2)).toBe("unavailable");
    expect(await loadAccount()).toEqual({ state: "pending", email: "john@example.no" });
  });
});
