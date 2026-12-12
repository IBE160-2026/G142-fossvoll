import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { DEFAULT_LOOK } from "@/rules/buddy-look";
import { db, SCHEMA_VERSION } from "./db";
import { getDeviceId } from "./device";
import { BUDDY_LOOK_ID, loadBuddyLook, saveBuddyLook } from "./buddy-look";
import { listOutbox } from "./outbox";
import { setNow, withEmptyDb } from "./test-db";

withEmptyDb();

describe("BuddyLook singleton", () => {
  it("shows the default look when no row exists (an existing install)", async () => {
    expect(await loadBuddyLook()).toEqual(DEFAULT_LOOK);
    expect(await db.buddyLook.count()).toBe(0);
  });

  it("saves the look and one outbox entry in the same write", async () => {
    setNow("2026-12-12T10:00:00.000Z");
    const look = { ...DEFAULT_LOOK, skin: "gyllen", hairColor: "blond" } as const;
    const record = await saveBuddyLook(look);
    const deviceId = await getDeviceId();
    expect(record).toEqual({
      ...look,
      id: BUDDY_LOOK_ID,
      updatedAt: "2026-12-12T10:00:00.000Z",
      deviceId,
      deletedAt: null,
      schemaVersion: SCHEMA_VERSION,
    });
    expect(await loadBuddyLook()).toEqual(look);
    expect(await listOutbox()).toEqual([
      {
        seq: 1,
        id: BUDDY_LOOK_ID,
        type: "BuddyLook",
        schemaVersion: SCHEMA_VERSION,
        updatedAt: "2026-12-12T10:00:00.000Z",
        deviceId,
        deletedAt: null,
        data: look,
      },
    ]);
  });

  it("last write wins: a changed look overwrites the one row; the same look writes nothing", async () => {
    await saveBuddyLook(DEFAULT_LOOK);
    await saveBuddyLook(DEFAULT_LOOK);
    expect(await db.buddyLook.count()).toBe(1);
    expect(await listOutbox()).toHaveLength(1);
    await saveBuddyLook({ ...DEFAULT_LOOK, legs: "sokker" });
    expect(await db.buddyLook.count()).toBe(1);
    expect((await loadBuddyLook()).legs).toBe("sokker");
    expect(await listOutbox()).toHaveLength(2);
  });

  it("an unknown id in a stored row falls back to the default for that field", async () => {
    await saveBuddyLook(DEFAULT_LOOK);
    await db.buddyLook.update(BUDDY_LOOK_ID, { skin: "grønn" } as never);
    expect((await loadBuddyLook()).skin).toBe(DEFAULT_LOOK.skin);
  });
});
