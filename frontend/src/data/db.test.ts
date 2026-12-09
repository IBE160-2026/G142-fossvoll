import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { describe, expect, it } from "vitest";
import { db } from "./db";

describe("schema v2 upgrade", () => {
  it("keeps a Story 1.3 (v1) database and adds splits, workouts and events", async () => {
    db.close();
    await Dexie.delete("reproute");
    const v1 = new Dexie("reproute");
    v1.version(1).stores({ userSettings: "id", outbox: "++seq, id", deviceSettings: "key" });
    await v1.table("userSettings").put({ id: "user-settings", timeZone: "Europe/Oslo" });
    await v1.table("outbox").add({ id: "user-settings", type: "UserSettings" });
    v1.close();

    await db.open();
    expect(db.verno).toBe(2);
    expect((await db.userSettings.get("user-settings"))?.timeZone).toBe("Europe/Oslo");
    expect(await db.outbox.count()).toBe(1);
    expect(await db.splits.count()).toBe(0);
    expect(db.workouts.schema.indexes.map((i) => i.name)).toEqual(["splitId"]);
    expect(db.events.schema.indexes.map((i) => i.name)).toEqual(["type"]);
  });
});
