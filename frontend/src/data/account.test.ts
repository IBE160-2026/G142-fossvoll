import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { finishAdoption, isFreshDevice, loadAccount, saveAccount, saveSignIn } from "./account";
import { db } from "./db";
import { getDeviceSetting, setDeviceSetting } from "./device-settings";
import { goToStep, saveEmail } from "./onboarding";
import { listOutbox } from "./outbox";
import { withEmptyDb } from "./test-db";
import { ensureUserSettings, updateUserSettings } from "./user-settings";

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

describe("a fresh device", () => {
  it("is one at Step 1 whose only data is the default settings", async () => {
    expect(await isFreshDevice()).toBe(true);
    await ensureUserSettings();
    expect(await isFreshDevice()).toBe(true);
  });

  it.each([
    ["past Step 1", () => goToStep(2)],
    ["onboarding done", () => setDeviceSetting("onboardingCompleted", true)],
    ["an event", async () => void (await db.events.add({ id: "e", type: "GoalChange", occurredAt: "x", deviceId: "d", schemaVersion: 1, data: {} } as never))],
    ["a Set", async () => void (await db.sets.put({ id: "s" } as never))],
    ["a Split", async () => void (await db.splits.put({ id: "sp" } as never))],
    ["a Workout", async () => void (await db.workouts.put({ id: "w" } as never))],
    ["a Buddy look", async () => void (await db.buddyLook.put({ id: "buddy-look" } as never))],
  ])("is not fresh with %s", async (_name, make) => {
    await make();
    expect(await isFreshDevice()).toBe(false);
  });
});

describe("signing in", () => {
  it("stores the token and email, clears the pending email and restarts the cursor", async () => {
    await saveEmail("john@example.no");
    await setDeviceSetting("syncCursor", 41);
    await saveSignIn("john@example.no", "jwt", { adopt: false });
    expect(await loadAccount()).toEqual({ state: "account", email: "john@example.no" });
    expect(await getDeviceSetting("pendingEmail")).toBe("");
    expect(await getDeviceSetting("syncCursor")).toBe(0);
  });

  it("keeps the device's data and its outbox when it has its own", async () => {
    await ensureUserSettings();
    await updateUserSettings({ name: "Jens" });
    const before = await listOutbox();
    await saveSignIn("john@example.no", "jwt", { adopt: false });
    expect(await listOutbox()).toEqual(before);
    expect((await db.userSettings.toArray())[0].name).toBe("Jens");
  });

  it("adopting drops the default settings and their outbox entry", async () => {
    await ensureUserSettings();
    expect(await listOutbox()).toHaveLength(1);
    await saveSignIn("john@example.no", "jwt", { adopt: true });
    expect(await listOutbox()).toEqual([]);
    expect(await db.userSettings.count()).toBe(0);
    expect(await getDeviceSetting("authToken")).toBe("jwt");
  });

  it("never stores a password", async () => {
    await saveSignIn("john@example.no", "jwt", { adopt: true });
    const rows = await db.deviceSettings.toArray();
    expect(rows.map((r) => r.key).sort()).toEqual(["accountEmail", "authToken", "pendingEmail", "syncCursor"]);
  });

  it("finishing an adoption with the account's plan completes onboarding", async () => {
    await db.userSettings.put({ id: "user-settings", activeSplitId: "split-1", timeZone: "UTC" } as never);
    expect(await finishAdoption()).toBe("plan");
    expect(await getDeviceSetting("onboardingCompleted")).toBe(true);
  });

  it("finishing an adoption of an empty account goes on at Step 2 with fresh settings", async () => {
    expect(await finishAdoption()).toBe("empty");
    expect(await getDeviceSetting("onboardingStep")).toBe(2);
    expect(await db.userSettings.count()).toBe(1);
  });
});
