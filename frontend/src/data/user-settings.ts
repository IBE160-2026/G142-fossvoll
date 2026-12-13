import { useLiveQuery } from "dexie-react-hooks";
import { db, type RecordData, type UserSettings } from "./db";
import { normalizeEffortScale, type EffortScale } from "@/rules/effort-scale";
import { recordData, writeEditable } from "./records";

/** The singleton's id. */
export const USER_SETTINGS_ID = "user-settings";

/** This device's IANA time zone, e.g. "Europe/Oslo". */
export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Creates `user-settings` on first start (with the device time zone) and writes its
 * outbox entry in the same transaction. Does nothing when it already exists.
 */
export async function ensureUserSettings(): Promise<UserSettings> {
  const record = await writeEditable<UserSettings>({
    table: db.userSettings,
    type: "UserSettings",
    id: USER_SETTINGS_ID,
    build: (prev) => (prev ? undefined : { timeZone: deviceTimeZone() }),
  });
  return record!;
}

/**
 * Changes `user-settings` (record + outbox entry in one transaction). `undefined` values in
 * the patch are ignored; a patch that changes nothing writes nothing (no new `updatedAt`,
 * no outbox entry) and returns the stored record.
 */
export async function updateUserSettings(patch: Partial<RecordData<UserSettings>>): Promise<UserSettings> {
  const changes = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  ) as Partial<RecordData<UserSettings>>;
  const record = await writeEditable<UserSettings>({
    table: db.userSettings,
    type: "UserSettings",
    id: USER_SETTINGS_ID,
    build: (prev) => {
      const unchanged =
        prev !== undefined &&
        (Object.keys(changes) as (keyof typeof changes)[]).every((key) => prev[key] === changes[key]);
      if (unchanged) return undefined;
      // Keeps every other field of the previous record (e.g. activeSplitId).
      return { ...(prev ? recordData(prev) : { timeZone: deviceTimeZone() }), ...changes };
    },
  });
  return record!;
}

/** Live `user-settings`; `undefined` while loading or before first start. */
export function useUserSettings(): UserSettings | undefined {
  return useLiveQuery(() => db.userSettings.get(USER_SETTINGS_ID), []);
}

/**
 * The name Buddy uses for the User, trimmed; `undefined` when there is none (or while it
 * loads), so every Buddy line falls back to its no-name variant.
 */
export function useUserName(): string | undefined {
  return useUserSettings()?.name?.trim() || undefined;
}

/** The chosen Effort scale (the default when unset); `undefined` while the settings load. */
export function useEffortScale(): EffortScale | undefined {
  const settings = useUserSettings();
  return settings ? normalizeEffortScale(settings.effortScale) : undefined;
}
