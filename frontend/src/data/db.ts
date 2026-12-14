import { Dexie, type Table } from "dexie";
import type { BuddyLookData } from "@/rules/buddy-look";
import type { RoomColorsData } from "@/rules/room-colors";
import type { Effort, EffortScale } from "@/rules/effort-scale";
import type { Energy, Feeling } from "@/rules/finish";
import type { GoalData } from "@/rules/goals";
import type { SessionFinish, SessionSnapshot } from "@/rules/session";
import type { WorkoutExercise } from "@/rules/workout-edit";

/** Schema version stamped on every record and outbox entry. */
export const SCHEMA_VERSION = 1;

/** `Workout.splitId` of an own Workout. */
export const OWN_WORKOUT_SPLIT_ID = "";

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

/** Editable record types that go into the outbox. */
export type EditableType = "UserSettings" | "BuddyLook" | "RoomColors" | "Split" | "Workout" | "Set";

/** Immutable event types. */
export type EventType = "GoalChange" | "SplitChosen" | "SessionStarted" | "SessionFinished" | "SessionFeedback" | "NudgeAnswer";

/** What an outbox entry carries: an editable record or an event. */
export type OutboxType = EditableType | EventType;

export interface UserSettings extends EditableRecord {
  /** IANA time zone, e.g. "Europe/Oslo". */
  timeZone: string;
  /** The Split the rotation runs on; unset until the plan is seeded (or chosen in Epic 2). */
  activeSplitId?: string;
  /** What Buddy calls the User (onboarding Step 2); unset or empty means no name. */
  name?: string;
  /** How the User rates Sets (Innstillinger); unset means the default scale. */
  effortScale?: EffortScale;
  /**
   * Whether the User wants Buddy's Monday greeting (Story 7.5). Unset until Buddy has asked once
   * on Hjem; `false` after "Nei takk" or a blocked permission. The account's choice: every
   * device follows it, each with its own push subscription.
   */
  weeklyGreeting?: boolean;
}

/** Buddy's look: a singleton (`buddy-look`), last-write-wins. A device without a row shows the default look. */
export interface BuddyLook extends EditableRecord, BuddyLookData {}

/** The room's wall and floor colors: a singleton (`room-colors`), last-write-wins. A device without a row shows the default room. */
export interface RoomColors extends EditableRecord, RoomColorsData {}

/** A training plan: an ordered set of Workouts (`Workout.splitId`). */
export interface Split extends EditableRecord {
  /** The content template it was made from, e.g. `split.full-body-ab`. */
  templateId: string;
}

export type { WorkoutExercise };

export interface Workout extends EditableRecord {
  /** The Split it belongs to; `""` (`OWN_WORKOUT_SPLIT_ID`) for the User's own Workouts, which are outside any rotation. */
  splitId: string;
  /** The content template it was made from, e.g. `workout.full-body-a` (gives its name). */
  templateId: string;
  /** The User's own name for an own Workout (trimmed, 1-40 characters); unset for Split Workouts. */
  name?: string;
  /** Rotation order within the Split, from 0. */
  position: number;
  exercises: WorkoutExercise[];
}

/**
 * One logged Set: an editable record (Story 1.8 edits and tombstones it). Its number in the
 * Session, the prefill and the station are derived, never stored.
 */
export interface SetRecord extends EditableRecord {
  /** The Session (its `SessionStarted` id) the Set was logged in. */
  sessionId: string;
  exerciseId: string;
  /** Kilograms as a decimal (`62.5`); 0 for bodyweight. */
  weightKg: number;
  /** A whole number ≥ 1. */
  reps: number;
  /** UTC ISO 8601: when LOGG SETT was tapped. */
  loggedAt: string;
  /** How hard it felt, on the scale it was logged with; absent when not rated. */
  effort?: Effort;
}

/** Data of each event type. */
export interface EventDataMap {
  /** The User's goals from an ISO Week on; the latest one effective on or before a Week applies. */
  GoalChange: GoalData;
  SplitChosen: { splitId: string; templateId: string };
  /** The immutable snapshot of the Workout the Session runs. Its event id is the Session id. */
  SessionStarted: SessionSnapshot;
  /** The frozen finish. Its event id equals the Session id; a second one is rejected. */
  SessionFinished: SessionFinish;
  /** The Finish questions' answers (UUIDv7 id); written only when at least one was given. */
  SessionFeedback: SessionFeedbackData;
  /** The answer to a progression nudge, written with that Exercise's first Set of the Session (UUIDv7 id). */
  NudgeAnswer: NudgeAnswerData;
}

/** "step": Set 1 was logged at the suggested weight; "keep": at any other weight. */
export interface NudgeAnswerData {
  sessionId: string;
  exerciseId: string;
  previousKg: number;
  suggestedKg: number;
  choice: "step" | "keep";
}

/** The answers to the two Finish questions; an unanswered one is left out. */
export interface SessionFeedbackData {
  sessionId: string;
  feeling?: Feeling;
  energy?: Energy;
}

/** An immutable event: written once, never changed or deleted. */
export interface EventRecord<T extends EventType = EventType> {
  /** UUIDv7. Unique per type: a `SessionFinished` reuses its Session's id. */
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
  /** Keyed by `[type+id]`: a Session's start and finish share its id. */
  events!: Table<EventRecord, [EventType, string]>;
  sets!: Table<SetRecord, string>;
  buddyLook!: Table<BuddyLook, string>;
  roomColors!: Table<RoomColors, string>;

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
    // v3 + v4 (Story 1.5): `SessionFinished.id` equals its Session's (`SessionStarted`) id,
    // so events are keyed by [type+id] instead of id. IndexedDB cannot change a primary key
    // in place: v3 moves the log aside, v4 recreates `events` and moves it back. A fresh
    // install creates v4 directly; an upgrade runs both steps in one version change.
    this.version(3)
      .stores({ events: null, eventsMove: "[type+id]" })
      .upgrade(async (tx) => {
        await tx.table("eventsMove").bulkAdd(await tx.table("events").toArray());
      });
    this.version(4)
      .stores({ eventsMove: null, events: "[type+id], id, type" })
      .upgrade(async (tx) => {
        await tx.table("events").bulkAdd(await tx.table("eventsMove").toArray());
      });
    // v5 (Story 1.7): logged Sets. Additive; earlier tables carry over unchanged.
    this.version(5).stores({ sets: "id, sessionId, exerciseId" });
    // v6 (Story 2.2): Buddy's look (singleton). Additive; earlier tables carry over unchanged.
    this.version(6).stores({ buddyLook: "id" });
    // v7 (Story 7.2): the room's colors (singleton). Additive; earlier tables carry over unchanged.
    this.version(7).stores({ roomColors: "id" });
  }
}

/** The one local database. Opens lazily on first use (never on the server). */
export const db = new RepRouteDb();

/** Opens the database explicitly (app start). */
export async function openDb(): Promise<void> {
  if (!db.isOpen()) await db.open();
}
