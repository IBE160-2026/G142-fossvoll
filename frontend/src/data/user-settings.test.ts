import "fake-indexeddb/auto";
import { validate, version } from "uuid";
import { describe, expect, it, vi } from "vitest";
import { db, SCHEMA_VERSION } from "./db";
import { getDeviceId } from "./device";
import { listOutbox } from "./outbox";
import { setNow, withEmptyDb } from "./test-db";
import { deviceTimeZone, ensureUserSettings, updateUserSettings, USER_SETTINGS_ID } from "./user-settings";

withEmptyDb();

describe("first start (empty DB)", () => {
  it("creates user-settings with the time zone and one matching outbox entry", async () => {
    setNow("2026-12-08T20:00:00.000Z");
    const record = await ensureUserSettings();
    const deviceId = await getDeviceId();

    expect(validate(deviceId) && version(deviceId)).toBe(7);
    expect(record).toEqual({
      id: USER_SETTINGS_ID,
      timeZone: deviceTimeZone(),
      updatedAt: "2026-12-08T20:00:00.000Z",
      deviceId,
      deletedAt: null,
      schemaVersion: SCHEMA_VERSION,
    });
    expect(await db.userSettings.get(USER_SETTINGS_ID)).toEqual(record);
    expect(await listOutbox()).toEqual([
      {
        seq: 1,
        id: USER_SETTINGS_ID,
        type: "UserSettings",
        schemaVersion: SCHEMA_VERSION,
        updatedAt: "2026-12-08T20:00:00.000Z",
        deviceId,
        deletedAt: null,
        data: { timeZone: deviceTimeZone() },
      },
    ]);
  });

  it("keeps the device id in device-local storage, made once", async () => {
    const [a, b] = await Promise.all([getDeviceId(), getDeviceId()]);
    expect(a).toBe(b);
    expect(await getDeviceId()).toBe(a);
    expect(await db.deviceSettings.get("deviceId")).toEqual({ key: "deviceId", value: a });
  });

  it("does not write again on later starts, even when called twice at once", async () => {
    await Promise.all([ensureUserSettings(), ensureUserSettings()]);
    await ensureUserSettings();
    expect(await db.userSettings.count()).toBe(1);
    expect(await db.outbox.count()).toBe(1);
  });
});

describe("updatedAt", () => {
  it("is strictly increasing for two writes in the same millisecond", async () => {
    setNow("2026-12-08T20:00:00.000Z");
    await ensureUserSettings();
    const second = await updateUserSettings({ timeZone: "Asia/Tokyo" });
    const third = await updateUserSettings({ timeZone: "America/New_York" });
    expect(second.updatedAt).toBe("2026-12-08T20:00:00.001Z");
    expect(third.updatedAt).toBe("2026-12-08T20:00:00.002Z");
    expect((await listOutbox()).map((e) => [e.seq, e.updatedAt, e.data])).toEqual([
      [1, "2026-12-08T20:00:00.000Z", { timeZone: deviceTimeZone() }],
      [2, "2026-12-08T20:00:00.001Z", { timeZone: "Asia/Tokyo" }],
      [3, "2026-12-08T20:00:00.002Z", { timeZone: "America/New_York" }],
    ]);
  });

  it("is prev + 1 ms when the clock went backwards", async () => {
    setNow("2026-12-08T20:00:00.000Z");
    await ensureUserSettings();
    setNow("2026-12-08T18:00:00.000Z");
    const record = await updateUserSettings({ timeZone: "Asia/Tokyo" });
    expect(record.updatedAt).toBe("2026-12-08T20:00:00.001Z");
  });
});

describe("updateUserSettings patches", () => {
  it("ignores undefined values in the patch", async () => {
    await ensureUserSettings();
    await updateUserSettings({ timeZone: "Asia/Tokyo" });
    const record = await updateUserSettings({ timeZone: undefined });
    expect(record.timeZone).toBe("Asia/Tokyo");
    expect((await db.userSettings.get(USER_SETTINGS_ID))?.timeZone).toBe("Asia/Tokyo");
    expect(await db.outbox.count()).toBe(2);
  });

  it("writes nothing when no value changes", async () => {
    setNow("2026-12-08T20:00:00.000Z");
    const before = await ensureUserSettings();
    setNow("2026-12-08T21:00:00.000Z");
    expect(await updateUserSettings({ timeZone: before.timeZone })).toEqual(before);
    expect(await updateUserSettings({})).toEqual(before);
    expect(await db.userSettings.get(USER_SETTINGS_ID)).toEqual(before);
    expect(await db.outbox.count()).toBe(1);
  });
});

describe("a write that fails mid-transaction", () => {
  it("stores neither the record nor the outbox entry, and rejects", async () => {
    await getDeviceId();
    vi.spyOn(db.outbox, "add").mockRejectedValueOnce(new Error("outbox add failed"));
    await expect(ensureUserSettings()).rejects.toThrow("outbox add failed");
    expect(await db.userSettings.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

  it("leaves the previous record unchanged on an update", async () => {
    const before = await ensureUserSettings();
    vi.spyOn(db.outbox, "add").mockRejectedValueOnce(new Error("outbox add failed"));
    await expect(updateUserSettings({ timeZone: "Asia/Tokyo" })).rejects.toThrow("outbox add failed");
    expect(await db.userSettings.get(USER_SETTINGS_ID)).toEqual(before);
    expect(await db.outbox.count()).toBe(1);
  });
});

describe("the name", () => {
  it("is kept by updateUserSettings with the rest of the record", async () => {
    await ensureUserSettings();
    await updateUserSettings({ activeSplitId: "split-1" });
    const record = await updateUserSettings({ name: "John" });
    expect(record).toMatchObject({ name: "John", activeSplitId: "split-1" });
    expect(await updateUserSettings({ name: "John" })).toEqual(record);
  });
});

describe("the Effort scale", () => {
  it("is stored with one outbox entry, keeps other fields, and touches no Set", async () => {
    await ensureUserSettings();
    await updateUserSettings({ activeSplitId: "split-1", name: "John" });
    const sets = await db.sets.count();
    const before = await db.outbox.count();
    const record = await updateUserSettings({ effortScale: "one-to-ten" });
    expect(record).toMatchObject({ effortScale: "one-to-ten", activeSplitId: "split-1", name: "John" });
    expect(await db.outbox.count()).toBe(before + 1);
    const last = (await listOutbox()).at(-1)!;
    expect(last.data).toMatchObject({ effortScale: "one-to-ten", activeSplitId: "split-1" });
    expect(await db.sets.count()).toBe(sets);
  });

  it("writes nothing when the same scale is picked again", async () => {
    await ensureUserSettings();
    const first = await updateUserSettings({ effortScale: "rpe" });
    const outbox = await db.outbox.count();
    expect(await updateUserSettings({ effortScale: "rpe" })).toEqual(first);
    expect(await db.outbox.count()).toBe(outbox);
  });
});
