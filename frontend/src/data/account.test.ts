import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { loadAccount, saveAccount } from "./account";
import { getDeviceSetting, setDeviceSetting } from "./device-settings";
import { saveEmail } from "./onboarding";
import { listOutbox } from "./outbox";
import { withEmptyDb } from "./test-db";

withEmptyDb();

describe("account", () => {
  it("is none on a fresh install", async () => {
    expect(await loadAccount()).toEqual({ state: "none" });
  });

  it("is pending after the offline email step", async () => {
    await saveEmail("john@example.no");
    expect(await loadAccount()).toEqual({ state: "pending", email: "john@example.no" });
  });

  it("saves the token and email, clears the pending email and moves onboarding on", async () => {
    await saveEmail("john@example.no");
    await saveAccount("john@example.no", "jwt.token.here", 2);
    expect(await loadAccount()).toEqual({ state: "account", email: "john@example.no" });
    expect(await getDeviceSetting("authToken")).toBe("jwt.token.here");
    expect(await getDeviceSetting("pendingEmail")).toBe("");
    expect(await getDeviceSetting("onboardingStep")).toBe(2);
  });

  it("leaves the step alone when no next step is given (a pending account made later)", async () => {
    await setDeviceSetting("onboardingStep", 5);
    await saveEmail("john@example.no");
    await setDeviceSetting("onboardingStep", 5);
    await saveAccount("john@example.no", "t");
    expect(await getDeviceSetting("onboardingStep")).toBe(5);
  });

  it("keeps the token out of the outbox and stores no password", async () => {
    await saveAccount("john@example.no", "jwt.token.here");
    expect(await listOutbox()).toEqual([]);
    const rows = await (await import("./db")).db.deviceSettings.toArray();
    expect(rows.map((r) => r.key).sort()).toEqual(["accountEmail", "authToken", "pendingEmail"]);
  });
});
