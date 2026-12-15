import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { DEFAULT_ROOM } from "@/rules/room-colors";
import { db, SCHEMA_VERSION } from "./db";
import { getDeviceId } from "./device";
import { loadRoomColors, ROOM_COLORS_ID, saveRoomColors } from "./room-colors";
import { listOutbox } from "./outbox";
import { setNow, withEmptyDb } from "./test-db";

withEmptyDb();

describe("RoomColors singleton", () => {
  it("shows the default room when no row exists (an existing install)", async () => {
    expect(await loadRoomColors()).toEqual(DEFAULT_ROOM);
    expect(await db.roomColors.count()).toBe(0);
  });

  it("saves the colors and one outbox entry in the same write", async () => {
    setNow("2026-12-14T10:00:00.000Z");
    const room = { wall: "skogshytta", floor: "nattokt" } as const;
    const record = await saveRoomColors(room);
    const deviceId = await getDeviceId();
    expect(record).toEqual({
      ...room,
      id: ROOM_COLORS_ID,
      updatedAt: "2026-12-14T10:00:00.000Z",
      deviceId,
      deletedAt: null,
      schemaVersion: SCHEMA_VERSION,
    });
    expect(await loadRoomColors()).toEqual(room);
    expect(await listOutbox()).toEqual([
      {
        seq: 1,
        id: ROOM_COLORS_ID,
        type: "RoomColors",
        schemaVersion: SCHEMA_VERSION,
        updatedAt: "2026-12-14T10:00:00.000Z",
        deviceId,
        deletedAt: null,
        data: room,
      },
    ]);
  });

  it("last write wins: a changed room overwrites the one row; the same room writes nothing", async () => {
    await saveRoomColors(DEFAULT_ROOM);
    await saveRoomColors(DEFAULT_ROOM);
    expect(await db.roomColors.count()).toBe(1);
    expect(await listOutbox()).toHaveLength(1);
    await saveRoomColors({ wall: "baerkveld", floor: "kanelhost" });
    expect(await db.roomColors.count()).toBe(1);
    expect(await listOutbox()).toHaveLength(2);
    expect(await loadRoomColors()).toEqual({ wall: "baerkveld", floor: "kanelhost" });
  });

  it("falls back per field for a stored value this version does not know", async () => {
    await db.roomColors.put({ id: ROOM_COLORS_ID, wall: "rosa", floor: "nattokt" } as never);
    expect(await loadRoomColors()).toEqual({ wall: "kanelhost", floor: "nattokt" });
  });
});
