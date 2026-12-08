import { v7 as uuidv7 } from "uuid";
import { db } from "./db";

const DEVICE_ID_KEY = "deviceId";

/**
 * This device's id: a UUIDv7 made once and kept in device-local storage. Created inside
 * one transaction, so concurrent first calls agree on the same id.
 */
export async function getDeviceId(): Promise<string> {
  return db.transaction("rw", db.deviceSettings, async () => {
    const row = await db.deviceSettings.get(DEVICE_ID_KEY);
    if (typeof row?.value === "string") return row.value;
    const id = uuidv7();
    await db.deviceSettings.put({ key: DEVICE_ID_KEY, value: id });
    return id;
  });
}
