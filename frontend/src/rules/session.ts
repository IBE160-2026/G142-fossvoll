// Session state from the event log (AD-17). Pure: no React, no Dexie, no network.
import type { RotationSession, SessionSource } from "./rotation";

/** One Exercise in a Session snapshot, copied at the start in Workout order. */
export interface SnapshotExercise {
  exerciseId: string;
  plannedSets: number;
  /** Resolved from `content/` at the start, so later content changes never move it. */
  equipmentId: string;
}

/**
 * The immutable copy of the Workout a Session runs (the `SessionStarted` data). The room,
 * and later the Mini-map, XP bar and history, read only this, never the live Workout.
 */
export interface SessionSnapshot {
  workoutId: string;
  /** The Workout's content template, e.g. `workout.full-body-a` (gives its name). */
  templateId: string;
  source: SessionSource;
  /** YYYY-MM-DD in `timeZone` at the start. */
  localStartDate: string;
  /** IANA time zone at the start. */
  timeZone: string;
  exercises: SnapshotExercise[];
}

/** The frozen finish of a Session (the `SessionFinished` data). */
export interface SessionFinish {
  loggedSetCount: number;
  /** UTC ISO 8601. */
  finishedAt: string;
}

/** The Session events as the rules see them (structurally, any stored event record fits). */
export interface SessionStartedEvent {
  /** The Session id. */
  id: string;
  type: "SessionStarted";
  occurredAt: string;
  data: SessionSnapshot;
}

export interface SessionFinishedEvent {
  /** Equal to the Session id. */
  id: string;
  type: "SessionFinished";
  occurredAt: string;
  data: SessionFinish;
}

export type SessionEvent = SessionStartedEvent | SessionFinishedEvent;

/** An open (unfinished) Session: its id, start and snapshot. */
export interface OpenSession {
  id: string;
  startedAt: string;
  snapshot: SessionSnapshot;
}

/** Newest first: by `occurredAt`, then by id (UUIDv7 ids sort by time). */
function newer(a: SessionStartedEvent, b: SessionStartedEvent): boolean {
  const at = Date.parse(a.occurredAt);
  const bt = Date.parse(b.occurredAt);
  return at !== bt ? at > bt : a.id > b.id;
}

/**
 * The open Session: the newest `SessionStarted` with no `SessionFinished` of the same id,
 * or `undefined`. At most one Session is open. (Story 1.11 adds the stale rule.)
 */
export function openSession(events: readonly SessionEvent[]): OpenSession | undefined {
  const finished = new Set(events.filter((e) => e.type === "SessionFinished").map((e) => e.id));
  let newest: SessionStartedEvent | undefined;
  for (const event of events) {
    if (event.type !== "SessionStarted" || finished.has(event.id)) continue;
    if (!newest || newer(event, newest)) newest = event;
  }
  return newest && { id: newest.id, startedAt: newest.occurredAt, snapshot: newest.data };
}

/**
 * Every started Session as the rotation sees it: open ones with `finishedAt: null`,
 * finished ones with their frozen `loggedSetCount`.
 */
export function toRotationHistory(events: readonly SessionEvent[]): RotationSession[] {
  const finishes = new Map<string, SessionFinish>();
  for (const event of events) if (event.type === "SessionFinished") finishes.set(event.id, event.data);
  return events
    .filter((event): event is SessionStartedEvent => event.type === "SessionStarted")
    .map((start) => {
      const finish = finishes.get(start.id);
      return {
        workoutId: start.data.workoutId,
        source: start.data.source,
        finishedAt: finish?.finishedAt ?? null,
        loggedSetCount: finish?.loggedSetCount ?? 0,
      };
    });
}
