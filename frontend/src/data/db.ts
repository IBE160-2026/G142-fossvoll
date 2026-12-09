import { Dexie, type Table } from "dexie";

/** Schema version stamped on every record and outbox entry. */
export const SCHEMA_VERSION = 1;

/** Fields every editable (last-write-wins) record carries. */
export interface EditableRecord {
  /** UUIDv7, or a fixed id for singletons (`user-settings`). */
  id: string;
  /** UTC ISO 8601; strictly increasing per record (see `stampEditable`). */
  updatedAt: string;
  /** The device that made this write. */
  deviceId: string;
  /** Tombstone: null while the record is live. Records are never hard-deleted. */
  deletedAt: string | null;
  schemaVersion: number;
}

/** A record's own fields, without the envelope. */
export type RecordData<T extends EditableRecord> = Omit<T, keyof EditableRecord>;

/** Editable record types that go into the outbox. Later stories add Set, Workout, Split. */
export type EditableType = "UserSettings";

export interface UserSettings extends EditableRecord {
  /** IANA time zone, e.g. "Europe/Oslo". */
  timeZone: string;
}

/**
 * One pending change for a later sync (Epic 6): the full envelope plus the record's data.
 * Device-local only: never synced itself.
 */
export interface OutboxEntry {
  /** Auto-increment order of writes on this device. */
  seq?: number;
  id: string;
  type: EditableType;
  schemaVersion: number;
  updatedAt: string;
  deviceId: string;
  deletedAt: string | null;
  data: Record<string, unknown>;
}

/** Device-local key-value row (never in the outbox). */
export interface DeviceSettingRow {
  key: string;
  value: unknown;
}

export class RepRouteDb extends Dexie {
  userSettings!: Table<UserSettings, string>;
  outbox!: Table<OutboxEntry, number>;
  deviceSettings!: Table<DeviceSettingRow, string>;

  constructor() {
    super("reproute");
    this.version(1).stores({
      userSettings: "id",
      outbox: "++seq, id",
      deviceSettings: "key",
    });
  }
}

/** The one local database. Opens lazily on first use (never on the server). */
export const db = new RepRouteDb();

/** Opens the database explicitly (app start). */
export async function openDb(): Promise<void> {
  if (!db.isOpen()) await db.open();
}
