import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
  dismissExpiredAsk,
  finishAdoption,
  isFreshDevice,
  leaveDeletedAccount,
  loadAccount,
  markAuthExpired,
  removeLocalData,
  saveAccount,
  saveSignIn,
  signOut,
  usableToken,
} from "./account";
import { db } from "./db";
import { getDeviceId } from "./device";
import { getDeviceSetting, setDeviceSetting } from "./device-settings";
import { goToStep, saveEmail } from "./onboarding";
import { listOutbox } from "./outbox";
import { ensureSeedPlan, loadPlan } from "./plan";
import { finishSession, startOrResumeSession } from "./session";
import { deleteSet, logSet } from "./sets";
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
    await saveAccount("john@example.no", "jwt.token.here", "u1", 2);
    expect(await loadAccount()).toEqual({ state: "account", email: "john@example.no", expired: false, dismissed: false });
    expect(await getDeviceSetting("authToken")).toBe("jwt.token.here");
    expect(await getDeviceSetting("pendingEmail")).toBe("");
    expect(await getDeviceSetting("onboardingStep")).toBe(2);
  });

  it("leaves the step alone when no next step is given (a pending account made later)", async () => {
    await setDeviceSetting("onboardingStep", 5);
    await saveEmail("john@example.no");
    await setDeviceSetting("onboardingStep", 5);
    await saveAccount("john@example.no", "t", "u1");
    expect(await getDeviceSetting("onboardingStep")).toBe(5);
  });

  it("keeps the token out of the outbox and stores no password", async () => {
    await saveAccount("john@example.no", "jwt.token.here", "u1");
    expect(await listOutbox()).toEqual([]);
    const rows = await (await import("./db")).db.deviceSettings.toArray();
    expect(rows.map((r) => r.key).sort()).toEqual(["accountEmail", "accountId", "authToken", "pendingEmail"]);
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
    ["room colors", async () => void (await db.roomColors.put({ id: "room-colors" } as never))],
  ])("is not fresh with %s", async (_name, make) => {
    await make();
    expect(await isFreshDevice()).toBe(false);
  });
});

describe("signing in", () => {
  it("stores the token and email, clears the pending email and restarts the cursor", async () => {
    await saveEmail("john@example.no");
    await setDeviceSetting("syncCursor", 41);
    await saveSignIn("john@example.no", "jwt", { adopt: false, accountId: "u1" });
    expect(await loadAccount()).toEqual({ state: "account", email: "john@example.no", expired: false, dismissed: false });
    expect(await getDeviceSetting("pendingEmail")).toBe("");
    expect(await getDeviceSetting("syncCursor")).toBe(0);
  });

  it("keeps the device's data and its outbox when it has its own", async () => {
    await ensureUserSettings();
    await updateUserSettings({ name: "Jens" });
    const before = await listOutbox();
    await saveSignIn("john@example.no", "jwt", { adopt: false, accountId: "u1" });
    expect(await listOutbox()).toEqual(before);
    expect((await db.userSettings.toArray())[0].name).toBe("Jens");
  });

  it("adopting drops the default settings and their outbox entry", async () => {
    await ensureUserSettings();
    expect(await listOutbox()).toHaveLength(1);
    await saveSignIn("john@example.no", "jwt", { adopt: true, accountId: "u1" });
    expect(await listOutbox()).toEqual([]);
    expect(await db.userSettings.count()).toBe(0);
    expect(await getDeviceSetting("authToken")).toBe("jwt");
  });

  it("never stores a password", async () => {
    await saveSignIn("john@example.no", "jwt", { adopt: true, accountId: "u1" });
    const rows = await db.deviceSettings.toArray();
    expect(rows.map((r) => r.key).sort()).toEqual([
      "accountEmail",
      "accountId",
      "authExpired",
      "authToken",
      "expiredDismissed",
      "pendingEmail",
      "syncCursor",
    ]);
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

const jwt = (exp: number) => `h.${btoa(JSON.stringify({ sub: "u1", exp })).replace(/=+$/, "")}.s`;
const NOW = Date.parse("2026-12-14T12:00:00.000Z");

describe("an expired login", () => {
  it("a token with no date, or one in the future, is usable", async () => {
    await saveAccount("john@example.no", "e2e.fake.token", "u1");
    expect(await usableToken(NOW)).toBe("e2e.fake.token");
    await saveAccount("john@example.no", jwt(NOW / 1000 + 60), "u1");
    expect(await usableToken(NOW)).not.toBeNull();
  });

  it("a token past its date is not usable, and flags the login before any request", async () => {
    await saveAccount("john@example.no", jwt(NOW / 1000 - 1), "u1");
    expect(await usableToken(NOW)).toBeNull();
    expect(await loadAccount()).toMatchObject({ state: "account", expired: true });
  });

  it("a flagged login is not usable, and no account has none", async () => {
    expect(await usableToken(NOW)).toBeNull();
    await saveAccount("john@example.no", "t", "u1");
    await markAuthExpired();
    expect(await usableToken(NOW)).toBeNull();
  });

  it("a new expiry asks again even after an earlier \"Ikke nå\"; the same one does not", async () => {
    await saveAccount("john@example.no", "t", "u1");
    await markAuthExpired();
    await dismissExpiredAsk();
    await markAuthExpired(); // already expired: nothing changes
    expect(await loadAccount()).toMatchObject({ expired: true, dismissed: true });
    await saveSignIn("john@example.no", "t2", { adopt: false, accountId: "u1" });
    expect(await loadAccount()).toMatchObject({ expired: false, dismissed: false });
    await markAuthExpired();
    expect(await loadAccount()).toMatchObject({ expired: true, dismissed: false });
  });

  it("signing in again as the same account keeps the stored cursor; another account restarts it", async () => {
    await saveAccount("john@example.no", "t", "u1");
    await setDeviceSetting("syncCursor", 41);
    await markAuthExpired();
    await saveSignIn("john@example.no", "t2", { adopt: false, accountId: "u1" });
    expect(await getDeviceSetting("syncCursor")).toBe(41);
    await saveSignIn("anna@example.no", "t3", { adopt: false, accountId: "u2" });
    expect(await getDeviceSetting("syncCursor")).toBe(0);
  });

  it("leaves the outbox alone, so a sign-in later pushes everything", async () => {
    await ensureUserSettings();
    await saveAccount("john@example.no", "t", "u1");
    await markAuthExpired();
    await updateUserSettings({ name: "Jens" });
    expect(await listOutbox()).toHaveLength(2);
    await saveSignIn("john@example.no", "t2", { adopt: false, accountId: "u1" });
    expect(await listOutbox()).toHaveLength(2);
  });
});

describe("logging out and removing the data", () => {
  it("logging out clears the login but keeps the account, the email and every record", async () => {
    await ensureUserSettings();
    await db.sets.put({ id: "s" } as never);
    await saveAccount("john@example.no", "t", "u1");
    await markAuthExpired();
    await signOut();
    expect(await loadAccount()).toEqual({ state: "signed-out", email: "john@example.no" });
    expect(await usableToken(NOW)).toBeNull();
    expect(await db.sets.count()).toBe(1);
    expect(await db.userSettings.count()).toBe(1);
    expect(await getDeviceSetting("accountId")).toBe("u1");
  });

  it("signing in again after logging out works for the same account", async () => {
    await saveAccount("john@example.no", "t", "u1");
    await signOut();
    await saveSignIn("john@example.no", "t2", { adopt: false, accountId: "u1" });
    expect(await loadAccount()).toMatchObject({ state: "account", email: "john@example.no" });
  });

  it("removing the data clears every table and every device setting but the device id", async () => {
    const deviceId = await getDeviceId();
    await ensureUserSettings();
    await db.sets.put({ id: "s" } as never);
    await db.splits.put({ id: "sp" } as never);
    await saveAccount("john@example.no", "t", "u1", 3);
    await setDeviceSetting("syncCursor", 9);
    await removeLocalData();
    for (const table of db.tables) {
      if (table.name !== "deviceSettings") expect(await table.count()).toBe(0);
    }
    expect((await db.deviceSettings.toArray()).map((r) => r.key)).toEqual(["deviceId"]);
    expect(await getDeviceId()).toBe(deviceId);
    expect(await loadAccount()).toEqual({ state: "none" });
    expect(await isFreshDevice()).toBe(true);
  });
});

describe("leaving a deleted account", () => {
  /** A phone with a plan, a Session with two Sets (one deleted), and an account that is synced. */
  async function syncedPhone(): Promise<void> {
    await ensureUserSettings();
    await ensureSeedPlan();
    const plan = (await loadPlan())!;
    const sessionId = await startOrResumeSession(plan.workouts[0]);
    await logSet({ sessionId, exerciseId: "exercise.bench-press-barbell", weightKg: 60, reps: 8 });
    const { set } = await logSet({ sessionId, exerciseId: "exercise.bench-press-barbell", weightKg: 60, reps: 8 });
    await deleteSet(set.id);
    await finishSession(sessionId);
    await saveAccount("john@example.no", "jwt", "u1");
    await setDeviceSetting("syncCursor", 41);
    await setDeviceSetting("lastSyncedAt", "2026-12-15T08:00:00.000Z");
    // Everything has been pushed and acknowledged.
    await db.outbox.clear();
  }

  it("has no account and no token, but keeps every record", async () => {
    await syncedPhone();
    const held = { sets: await db.sets.count(), events: await db.events.count(), workouts: await db.workouts.count() };
    await leaveDeletedAccount();
    expect(await loadAccount()).toEqual({ state: "none" });
    for (const key of ["authToken", "accountEmail", "accountId", "pendingEmail", "authExpired", "syncCursor", "lastSyncedAt"]) {
      expect(await getDeviceSetting(key as never)).toBeNull();
    }
    expect({ sets: await db.sets.count(), events: await db.events.count(), workouts: await db.workouts.count() }).toEqual(held);
    expect(await getDeviceId()).toBeTruthy();
  });

  it("queues every record again, once each: editables, tombstones and events", async () => {
    await syncedPhone();
    await leaveDeletedAccount();
    const outbox = await listOutbox();
    const every = [
      ...(await db.userSettings.toArray()).map((r) => `UserSettings:${r.id}`),
      ...(await db.splits.toArray()).map((r) => `Split:${r.id}`),
      ...(await db.workouts.toArray()).map((r) => `Workout:${r.id}`),
      ...(await db.sets.toArray()).map((r) => `Set:${r.id}`),
      ...(await db.events.toArray()).map((e) => `${e.type}:${e.id}`),
    ].sort();
    expect(outbox.map((e) => `${e.type}:${e.id}`).sort()).toEqual(every);
    expect(outbox.filter((e) => e.type === "Set")).toHaveLength(2);
    expect(outbox.filter((e) => e.type === "Set" && e.deletedAt !== null)).toHaveLength(1);
    expect(outbox.map((e) => e.type)).toEqual(expect.arrayContaining(["SessionStarted", "SessionFinished"]));
    const times = outbox.map((e) => e.updatedAt);
    expect(times).toEqual([...times].sort());
  });

  it("does not queue an entry twice when the outbox still held some", async () => {
    await syncedPhone();
    await updateUserSettings({ name: "Jens" });
    expect(await listOutbox()).toHaveLength(1);
    await leaveDeletedAccount();
    const keys = (await listOutbox()).map((e) => `${e.type}:${e.id}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.filter((k) => k.startsWith("UserSettings:"))).toHaveLength(1);
  });

  it("lets a later sign-in as any account push the whole history", async () => {
    await syncedPhone();
    await leaveDeletedAccount();
    const queued = (await listOutbox()).length;
    expect(await isFreshDevice()).toBe(false); // it has a plan: it merges instead of adopting
    await saveSignIn("anna@example.no", "t", { adopt: false, accountId: "u2" });
    expect(await listOutbox()).toHaveLength(queued);
    expect(await getDeviceSetting("syncCursor")).toBe(0);
  });

  it("a late refusal on the phone that left does not flag a login it no longer has", async () => {
    await syncedPhone();
    await leaveDeletedAccount();
    await markAuthExpired();
    expect(await getDeviceSetting("authExpired")).toBeNull();
    expect(await loadAccount()).toEqual({ state: "none" });
  });
});
