import { useLiveQuery } from "dexie-react-hooks";
import type { BuddyLookData } from "@/rules/buddy-look";
import type { GoalAnswers } from "@/rules/goals";
import type { RealityAnswers } from "@/rules/reality-check";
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
  /** Onboarding (Epic 2): the step the User is on, 1–6. Unset until Step 1 is left. */
  onboardingStep: number;
  /** Onboarding is done on this device and never shown again. */
  onboardingCompleted: boolean;
  /** The email from Step 1: a pending account, never synced in Epic 2 (no password is ever stored). */
  pendingEmail: string;
  /** The app JWT from the account (Story 6.1). Device-local: never in the outbox, never synced. */
  authToken: string;
  /** The email of the account that `authToken` belongs to (the pending email moves here). */
  accountEmail: string;
  /** The id of the account this device's data belongs to (kept after "Logg ut"). Device-local. */
  accountId: string;
  /** The login ran out or the server rejected it: sync is paused until the User signs in again. */
  authExpired: boolean;
  /** The User tapped "Ikke nå" on Buddy's question to sign in again; clears at the next sign-in. */
  expiredDismissed: boolean;
  /** Sync (Story 6.2): the server sequence number the last pull reached. Device-local. */
  syncCursor: number;
  /** Sync (Story 6.2): when the last sync finished without a failure (UTC ISO). Device-local. */
  lastSyncedAt: string;
  /** Push (Story 7.5): `<accountId>:<endpoint>` of the subscription the server has for this device. Device-local. */
  pushRegistered: string;
  /** Onboarding Step 2: the look being picked, until NESTE saves it as `BuddyLook`. Never synced. */
  buddyLookDraft: BuddyLookData;
  /** Onboarding Step 2: the name field's text, until NESTE saves it. Never synced. */
  nameDraft: string;
  /** Onboarding Step 3: the answers so far, until NESTE writes the `GoalChange`. Never synced. */
  goalsDraft: GoalAnswers;
  /** Onboarding Step 4: the ticked Equipment ids, until NESTE or "Hopp over" settles them. Never synced. */
  equipmentDraft: string[];
  /** Onboarding Step 5: the Reality Check answers; kept after the step (Back restores them). Never synced. */
  realityDraft: RealityAnswers;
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
