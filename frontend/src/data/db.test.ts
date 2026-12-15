import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { describe, expect, it } from "vitest";
import { db } from "./db";

describe("schema upgrades", () => {
  it("keeps a Story 1.3 (v1) database and adds splits, workouts and events", async () => {
    db.close();
    await Dexie.delete("reproute");
    const v1 = new Dexie("reproute");
    v1.version(1).stores({ userSettings: "id", outbox: "++seq, id", deviceSettings: "key" });
    await v1.table("userSettings").put({ id: "user-settings", timeZone: "Europe/Oslo" });
    await v1.table("outbox").add({ id: "user-settings", type: "UserSettings" });
    v1.close();

    await db.open();
    expect(db.verno).toBe(7);
    expect((await db.userSettings.get("user-settings"))?.timeZone).toBe("Europe/Oslo");
    expect(await db.outbox.count()).toBe(1);
    expect(await db.splits.count()).toBe(0);
    expect(await db.events.count()).toBe(0);
    expect(db.workouts.schema.indexes.map((i) => i.name)).toEqual(["splitId"]);
  });

  it("moves a Story 1.4 (v2) event log to the [type+id] key, keeping every event", async () => {
    db.close();
    await Dexie.delete("reproute");
    const v2 = new Dexie("reproute");
    v2.version(1).stores({ userSettings: "id", outbox: "++seq, id", deviceSettings: "key" });
    v2.version(2).stores({ splits: "id", workouts: "id, splitId", events: "id, type" });
    const chosen = {
      id: "0193a000-0000-7000-8000-000000000001",
      type: "SplitChosen",
      occurredAt: "2026-12-09T18:00:00.000Z",
      deviceId: "device",
      schemaVersion: 1,
      data: { splitId: "split-1", templateId: "split.full-body-ab" },
    };
    await v2.table("events").add(chosen);
    await v2.table("splits").put({ id: "split-1", templateId: "split.full-body-ab" });
    v2.close();

    await db.open();
    expect(db.verno).toBe(7);
    expect(db.events.schema.primKey.keyPath).toEqual(["type", "id"]);
    expect(db.events.schema.indexes.map((i) => i.name).sort()).toEqual(["id", "type"]);
    expect(db.tables.map((t) => t.name)).not.toContain("eventsMove");
    expect(await db.events.toArray()).toEqual([chosen]);
    expect(await db.events.get(["SplitChosen", chosen.id])).toEqual(chosen);
    expect(await db.splits.count()).toBe(1);

    // A Session's start and finish can now share its id.
    const sessionId = "0193a000-0000-7000-8000-000000000002";
    await db.events.add({ ...chosen, id: sessionId, type: "SessionStarted" } as never);
    await db.events.add({ ...chosen, id: sessionId, type: "SessionFinished" } as never);
    expect(await db.events.where("id").equals(sessionId).count()).toBe(2);
    await expect(db.events.add({ ...chosen, id: sessionId, type: "SessionFinished" } as never)).rejects.toThrow();
  });

  it("adds sets to a Story 1.5 (v4) database, keeping every event and outbox entry", async () => {
    db.close();
    await Dexie.delete("reproute");
    const v4 = new Dexie("reproute");
    v4.version(1).stores({ userSettings: "id", outbox: "++seq, id", deviceSettings: "key" });
    v4.version(2).stores({ splits: "id", workouts: "id, splitId", events: "id, type" });
    v4.version(3).stores({ events: null, eventsMove: "[type+id]" });
    v4.version(4).stores({ eventsMove: null, events: "[type+id], id, type" });
    const started = {
      id: "0193a000-0000-7000-8000-000000000003",
      type: "SessionStarted",
      occurredAt: "2026-12-10T18:00:00.000Z",
      deviceId: "device",
      schemaVersion: 1,
      data: { workoutId: "w", templateId: "workout.full-body-a", exercises: [] },
    };
    await v4.table("events").add(started);
    await v4.table("outbox").add({ id: started.id, type: "SessionStarted" });
    v4.close();

    await db.open();
    expect(db.verno).toBe(7);
    expect(await db.events.toArray()).toEqual([started]);
    expect(await db.outbox.count()).toBe(1);
    expect(await db.sets.count()).toBe(0);
    expect(db.sets.schema.primKey.keyPath).toBe("id");
    expect(db.sets.schema.indexes.map((i) => i.name).sort()).toEqual(["exerciseId", "sessionId"]);
  });
  it("adds buddyLook to a Story 2.1 (v5) database, keeping its rows", async () => {
    db.close();
    await Dexie.delete("reproute");
    const v5 = new Dexie("reproute");
    v5.version(1).stores({ userSettings: "id", outbox: "++seq, id", deviceSettings: "key" });
    v5.version(2).stores({ splits: "id", workouts: "id, splitId", events: "id, type" });
    v5.version(3).stores({ events: null, eventsMove: "[type+id]" });
    v5.version(4).stores({ eventsMove: null, events: "[type+id], id, type" });
    v5.version(5).stores({ sets: "id, sessionId, exerciseId" });
    await v5.table("userSettings").add({ id: "user-settings", timeZone: "Europe/Oslo" });
    v5.close();

    await db.open();
    expect(db.verno).toBe(7);
    expect(await db.userSettings.get("user-settings")).toMatchObject({ timeZone: "Europe/Oslo" });
    expect(await db.buddyLook.count()).toBe(0);
    expect(db.buddyLook.schema.primKey.keyPath).toBe("id");
  });
  it("adds roomColors to a Story 2.2 (v6) database, keeping its rows", async () => {
    db.close();
    await Dexie.delete("reproute");
    const v6 = new Dexie("reproute");
    v6.version(1).stores({ userSettings: "id", outbox: "++seq, id", deviceSettings: "key" });
    v6.version(2).stores({ splits: "id", workouts: "id, splitId", events: "id, type" });
    v6.version(3).stores({ events: null, eventsMove: "[type+id]" });
    v6.version(4).stores({ eventsMove: null, events: "[type+id], id, type" });
    v6.version(5).stores({ sets: "id, sessionId, exerciseId" });
    v6.version(6).stores({ buddyLook: "id" });
    await v6.table("buddyLook").add({ id: "buddy-look", skin: "lys" });
    v6.close();

    await db.open();
    expect(db.verno).toBe(7);
    expect(await db.buddyLook.get("buddy-look")).toMatchObject({ skin: "lys" });
    expect(await db.roomColors.count()).toBe(0);
    expect(db.roomColors.schema.primKey.keyPath).toBe("id");
  });
});
