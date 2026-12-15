import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "./db";
import { ackOutbox, applyRemote, getSyncCursor, setSyncCursor, takeOutboxBatch, type RemoteRecord } from "./sync-store";
import { listOutbox } from "./outbox";
import { withEmptyDb } from "./test-db";
import { ensureUserSettings } from "./user-settings";

withEmptyDb();

const set = (over: Partial<RemoteRecord> = {}): RemoteRecord => ({
  id: "set-1",
  type: "Set",
  schemaVersion: 1,
  updatedAt: "2026-12-14T09:00:00.000Z",
  deviceId: "dev-b",
  deletedAt: null,
  data: { sessionId: "s1", exerciseId: "exercise.bench-press-barbell", weightKg: 60, reps: 8 },
  ...over,
});

const stored = () => db.sets.get("set-1");

describe("applyRemote: editables", () => {
  it("adds a record the device lacks, as the whole record, with no outbox entry", async () => {
    await applyRemote([set()]);
    expect(await stored()).toMatchObject({
      id: "set-1",
      weightKg: 60,
      updatedAt: "2026-12-14T09:00:00.000Z",
      deviceId: "dev-b",
      deletedAt: null,
      schemaVersion: 1,
    });
    expect(await listOutbox()).toEqual([]);
  });

  it("replaces a local record only when the remote one is later", async () => {
    await applyRemote([set()]);
    await applyRemote([set({ updatedAt: "2026-12-14T09:00:05.000Z", data: { weightKg: 65 } })]);
    expect((await stored())?.weightKg).toBe(65);
    await applyRemote([set({ updatedAt: "2026-12-14T09:00:01.000Z", data: { weightKg: 50 } })]);
    expect((await stored())?.weightKg).toBe(65);
  });

  it("leaves an equal write alone (this device's own echo)", async () => {
    await applyRemote([set()]);
    await applyRemote([set({ data: { weightKg: 99 } })]);
    expect((await stored())?.weightKg).toBe(60);
  });

  it("breaks a tie by the larger deviceId", async () => {
    await applyRemote([set({ deviceId: "dev-b", data: { weightKg: 60 } })]);
    await applyRemote([set({ deviceId: "dev-a", data: { weightKg: 1 } })]);
    expect((await stored())?.weightKg).toBe(60);
    await applyRemote([set({ deviceId: "dev-c", data: { weightKg: 70 } })]);
    expect(await stored()).toMatchObject({ weightKg: 70, deviceId: "dev-c" });
  });

  it("applies a tombstone", async () => {
    await applyRemote([set()]);
    const at = "2026-12-14T09:00:09.000Z";
    await applyRemote([set({ updatedAt: at, deletedAt: at })]);
    expect((await stored())?.deletedAt).toBe(at);
  });

  it("keeps a newer local edit over an older remote one, and its outbox entry", async () => {
    const mine = await ensureUserSettings();
    const before = await listOutbox();
    await applyRemote([
      {
        id: mine.id,
        type: "UserSettings",
        schemaVersion: 1,
        updatedAt: "2000-01-01T00:00:00.000Z",
        deviceId: "dev-z",
        deletedAt: null,
        data: { timeZone: "Asia/Tokyo" },
      },
    ]);
    expect((await db.userSettings.get(mine.id))?.timeZone).toBe(mine.timeZone);
    expect(await listOutbox()).toEqual(before);
  });

  it("puts each type in its table", async () => {
    await applyRemote([
      { ...set(), id: "u", type: "UserSettings", data: { timeZone: "UTC" } },
      { ...set(), id: "buddy-look", type: "BuddyLook", data: { skin: "x" } },
      { ...set(), id: "room-colors", type: "RoomColors", data: { wall: "nattokt" } },
      { ...set(), id: "sp", type: "Split", data: { name: "S" } },
      { ...set(), id: "wo", type: "Workout", data: { splitId: "sp" } },
    ]);
    expect(await db.userSettings.get("u")).toBeDefined();
    expect(await db.buddyLook.get("buddy-look")).toBeDefined();
    expect(await db.roomColors.get("room-colors")).toBeDefined();
    expect(await db.splits.get("sp")).toBeDefined();
    expect(await db.workouts.get("wo")).toBeDefined();
    expect(await listOutbox()).toEqual([]);
  });
});

describe("applyRemote: events", () => {
  const event = (type: string, over: Partial<RemoteRecord> = {}): RemoteRecord => ({
    id: "s1",
    type,
    schemaVersion: 1,
    updatedAt: "2026-12-14T09:00:00.000Z",
    deviceId: "dev-b",
    deletedAt: null,
    data: { n: 1 },
    ...over,
  });

  it("adds a SessionStarted and a SessionFinished with the same id", async () => {
    await applyRemote([event("SessionStarted"), event("SessionFinished")]);
    expect(await db.events.get(["SessionStarted", "s1"])).toMatchObject({ occurredAt: "2026-12-14T09:00:00.000Z" });
    expect(await db.events.get(["SessionFinished", "s1"])).toBeDefined();
    expect(await listOutbox()).toEqual([]);
  });

  it("never overwrites an event it already has", async () => {
    await applyRemote([event("GoalChange")]);
    await applyRemote([event("GoalChange", { updatedAt: "2026-12-15T09:00:00.000Z", data: { n: 2 } })]);
    expect((await db.events.get(["GoalChange", "s1"]))?.data).toEqual({ n: 1 });
  });
});

describe("applyRemote: unknown types", () => {
  it("skips a type this version does not know, and still applies the rest", async () => {
    await applyRemote([set({ id: "x", type: "FutureThing" }), set()]);
    expect(await stored()).toBeDefined();
    expect(await db.events.count()).toBe(0);
  });

  it("does not trust inherited property names as types", async () => {
    await applyRemote([set({ type: "constructor" }), set({ type: "toString" })]);
    expect(await db.sets.count()).toBe(0);
  });
});

describe("the outbox and the cursor", () => {
  it("takes the oldest entries first and removes the acknowledged ones", async () => {
    await db.outbox.bulkAdd(
      [1, 2, 3].map((n) => ({
        id: `r${n}`,
        type: "Set" as const,
        schemaVersion: 1,
        updatedAt: "2026-12-14T09:00:00.000Z",
        deviceId: "d",
        deletedAt: null,
        data: {},
      })),
    );
    const batch = await takeOutboxBatch(2);
    expect(batch.map((e) => e.id)).toEqual(["r1", "r2"]);
    await ackOutbox(batch.map((e) => e.seq as number));
    expect((await listOutbox()).map((e) => e.id)).toEqual(["r3"]);
  });

  it("starts the cursor at 0 and keeps what was set", async () => {
    expect(await getSyncCursor()).toBe(0);
    await setSyncCursor(42);
    expect(await getSyncCursor()).toBe(42);
  });
});

describe("two devices (Story 6.3)", () => {
  const t = (n: number) => `2026-12-14T09:00:${String(n).padStart(2, "0")}.000Z`;

  it("whole-record last-write-wins in either order, a tombstone included", async () => {
    // Device A edited at :05 (62.5 kg), device B at :08 (it deleted the Set).
    const a = set({ deviceId: "dev-a", updatedAt: t(5), data: { weightKg: 62.5, reps: 8 } });
    const b = set({ deviceId: "dev-b", updatedAt: t(8), deletedAt: t(8), data: { weightKg: 60, reps: 8 } });

    await applyRemote([a, b]);
    const forward = await stored();
    await db.sets.clear();
    await applyRemote([b, a]);
    const backward = await stored();

    expect(forward).toEqual(backward);
    expect(forward).toMatchObject({ deletedAt: t(8), deviceId: "dev-b", weightKg: 60 });
  });

  it("never mixes fields of two writes: the loser's data is gone whole", async () => {
    await applyRemote([set({ deviceId: "dev-a", updatedAt: t(1), data: { weightKg: 50, reps: 5, extra: true } })]);
    await applyRemote([set({ deviceId: "dev-b", updatedAt: t(2), data: { weightKg: 70, reps: 3 } })]);
    const record = await stored();
    expect(record).toMatchObject({ weightKg: 70, reps: 3 });
    expect(record).not.toHaveProperty("extra");
  });

  it("a device's pushed history and the account's events are a union", async () => {
    await applyRemote([
      { ...set(), id: "mine", type: "SessionStarted", data: { workoutId: "w1" } },
      { ...set(), id: "theirs", type: "SessionStarted", deviceId: "dev-z", data: { workoutId: "w2" } },
    ]);
    expect((await db.events.where("type").equals("SessionStarted").toArray()).map((e) => e.id).sort()).toEqual([
      "mine",
      "theirs",
    ]);
  });
});
