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
  /** The User's own name for an own Workout (which has no template); copied at the start. */
  name?: string;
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
 * or `undefined`. At most one Session is unfinished-and-newest. Staleness is separate
 * (`currentOpenSession`, `staleSessions`): the room still loads this one so Fortsett works.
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

/** A Session with no activity for longer than this is stale (AD-18). */
export const STALE_AFTER_MS = 4 * 60 * 60 * 1000;

/** The latest activity per Session id (UTC ISO): its Sets' `loggedAt` / `updatedAt`. */
export type LastActivity = ReadonlyMap<string, string>;

/** Every unfinished Session, newest first. */
function unfinishedNewestFirst(events: readonly SessionEvent[]): SessionStartedEvent[] {
  const finished = new Set(events.filter((e) => e.type === "SessionFinished").map((e) => e.id));
  return events
    .filter((e): e is SessionStartedEvent => e.type === "SessionStarted" && !finished.has(e.id))
    .sort((a, b) => (newer(a, b) ? -1 : newer(b, a) ? 1 : 0));
}

/** When the Session last saw activity: the latest of its start and its Sets' times. */
export function lastActivityOf(start: SessionStartedEvent, activity: LastActivity): number {
  const setTime = Date.parse(activity.get(start.id) ?? "");
  const startTime = Date.parse(start.occurredAt);
  return Number.isNaN(setTime) ? startTime : Math.max(startTime, setTime);
}

const isStale = (start: SessionStartedEvent, activity: LastActivity, now: Date) =>
  now.getTime() - lastActivityOf(start, activity) > STALE_AFTER_MS;

const toOpen = (e: SessionStartedEvent): OpenSession => ({ id: e.id, startedAt: e.occurredAt, snapshot: e.data });

/**
 * The open Session (AD-18): the newest unfinished one, unless it is stale. Older unfinished
 * Sessions are never open. Writes nothing.
 */
export function currentOpenSession(
  events: readonly SessionEvent[],
  activity: LastActivity,
  now: Date,
): OpenSession | undefined {
  const [newest] = unfinishedNewestFirst(events);
  return newest && !isStale(newest, activity, now) ? toOpen(newest) : undefined;
}

/** A stale Session and when it last saw activity (UTC ISO; the start when it has none). */
export interface StaleSession extends OpenSession {
  lastActivityAt: string;
}

/**
 * Stale Sessions, newest first: every unfinished Session except the open one (older ones
 * are stale at once; the newest is stale after 4 h without activity). Writes nothing.
 */
export function staleSessions(events: readonly SessionEvent[], activity: LastActivity, now: Date): StaleSession[] {
  const unfinished = unfinishedNewestFirst(events);
  return unfinished
    .filter((e, i) => i > 0 || isStale(e, activity, now))
    .map((e) => ({ ...toOpen(e), lastActivityAt: new Date(lastActivityOf(e, activity)).toISOString() }));
}
