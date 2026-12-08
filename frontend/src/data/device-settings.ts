import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";

/**
 * Device-local settings: kept on this device only, never in the outbox. Sound, vibration,
 * animations and the joystick side get their UI in Epic 7.
 */
export interface DeviceSettings {
  /** Made once by `getDeviceId()`; not writable here. */
  deviceId: string;
  sound: boolean;
  vibration: boolean;
  animations: boolean;
  joystickSide: "left" | "right";
  /** The iPhone Home Screen invitation was dismissed. */
  homeScreenInviteDismissed: boolean;
}

export type DeviceSettingKey = keyof DeviceSettings;
export type WritableDeviceSettingKey = Exclude<DeviceSettingKey, "deviceId">;

/** A stored value, or `null` when it was never set. */
export async function getDeviceSetting<K extends DeviceSettingKey>(key: K): Promise<DeviceSettings[K] | null> {
  const row = await db.deviceSettings.get(key);
  return row === undefined ? null : (row.value as DeviceSettings[K]);
}

/** Stores a device-local value. No outbox entry. */
export async function setDeviceSetting<K extends WritableDeviceSettingKey>(
  key: K,
  value: DeviceSettings[K],
): Promise<void> {
  await db.deviceSettings.put({ key, value });
}

/**
 * Live value: `undefined` while loading, `null` when never set or unreadable (e.g. no
 * IndexedDB), so it never throws during render.
 */
export function useDeviceSetting<K extends DeviceSettingKey>(key: K): DeviceSettings[K] | null | undefined {
  return useLiveQuery(async () => {
    try {
      return await getDeviceSetting(key);
    } catch {
      return null;
    }
  }, [key]);
}
