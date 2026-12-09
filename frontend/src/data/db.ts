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

/** Editable record types that go into the outbox. Story 1.7 adds Set. */
export type EditableType = "UserSettings" | "Split" | "Workout";

/** Immutable event types. Story 1.5 adds SessionStarted and SessionFinished. */
export type EventType = "SplitChosen";

/** What an outbox entry carries: an editable record or an event. */
export type OutboxType = EditableType | EventType;

export interface UserSettings extends EditableRecord {
  /** IANA time zone, e.g. "Europe/Oslo". */
  timeZone: string;
  /** The Split the rotation runs on; unset until the plan is seeded (or chosen in Epic 2). */
  activeSplitId?: string;
}

/** A training plan: an ordered set of Workouts (`Workout.splitId`). */
export interface Split extends EditableRecord {
  /** The content template it was made from, e.g. `split.full-body-ab`. */
  templateId: string;
}

/** One planned Exercise in a Workout: content ids and counts only, never copied text. */
export interface WorkoutExercise {
  exerciseId: string;
  plannedSets: number;
}

export interface Workout extends EditableRecord {
  splitId: string;
  /** The content template it was made from, e.g. `workout.full-body-a` (gives its name). */
  templateId: string;
  /** Rotation order within the Split, from 0. */
  position: number;
  exercises: WorkoutExercise[];
}

/** Data of each event type. */
export interface EventDataMap {
  SplitChosen: { splitId: string; templateId: string };
}

/** An immutable event: written once, never changed or deleted. */
export interface EventRecord<T extends EventType = EventType> {
  /** UUIDv7. */
  id: string;
  type: T;
  /** UTC ISO 8601. */
  occurredAt: string;
  deviceId: string;
  schemaVersion: number;
  data: EventDataMap[T];
}

/**
 * One pending change for a later sync (Epic 6): the full envelope plus the record's data.
 * Device-local only: never synced itself.
 */
export interface OutboxEntry {
  /** Auto-increment order of writes on this device. */
  seq?: number;
  id: string;
  type: OutboxType;
  schemaVersion: number;
  /** For an event: its `occurredAt`. */
  updatedAt: string;
  deviceId: string;
  /** Always null for an event. */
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
  splits!: Table<Split, string>;
  workouts!: Table<Workout, string>;
  events!: Table<EventRecord, string>;

  constructor() {
    super("reproute");
    this.version(1).stores({
      userSettings: "id",
      outbox: "++seq, id",
      deviceSettings: "key",
    });
    // v2 (Story 1.4): the plan and the event log. Earlier tables carry over unchanged.
    this.version(2).stores({
      splits: "id",
      workouts: "id, splitId",
      events: "id, type",
    });
  }
}

/** The one local database. Opens lazily on first use (never on the server). */
export const db = new RepRouteDb();

/** Opens the database explicitly (app start). */
export async function openDb(): Promise<void> {
  if (!db.isOpen()) await db.open();
}
