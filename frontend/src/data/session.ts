import { useLiveQuery } from "dexie-react-hooks";
import { content } from "@/content";
import type { Energy, Feeling } from "@/rules/finish";
import { finishesOf, level } from "@/rules/level";
import { localDate } from "@/rules/local-date";
import type { SessionSource } from "@/rules/rotation";
import {
  currentOpenSession,
  openSession,
  staleSessions,
  type LastActivity,
  type OpenSession,
  type StaleSession,
  type SessionEvent,
  type SessionFinish,
  type SessionSnapshot,
} from "@/rules/session";
import { db, type EventRecord, type SessionFeedbackData, type Workout } from "./db";
import { appendEvent } from "./events";
import { deviceTimeZone, USER_SETTINGS_ID } from "./user-settings";

type SessionEventRecord = EventRecord<"SessionStarted"> | EventRecord<"SessionFinished">;

/** Every `SessionStarted` and `SessionFinished` event, in no particular order. */
export async function listSessionEvents(): Promise<SessionEventRecord[]> {
  return (await db.events.where("type").anyOf("SessionStarted", "SessionFinished").toArray()) as SessionEventRecord[];
}

/** The latest Set time (logged, edited or deleted) per Session id. */
export async function lastActivityBySession(): Promise<LastActivity> {
  const latest = new Map<string, string>();
  await db.sets.each((set) => {
    for (const time of [set.loggedAt, set.updatedAt]) {
      const prev = latest.get(set.sessionId);
      if (!prev || time > prev) latest.set(set.sessionId, time);
    }
  });
  return latest;
}

/** The snapshot of a Workout at the start: Exercises in Workout order, Equipment from `content/`. */
function snapshotOf(
  workout: Pick<Workout, "id" | "templateId" | "exercises" | "name">,
  now: Date,
  timeZone: string,
  source: SessionSource,
): SessionSnapshot {
  return {
    workoutId: workout.id,
    templateId: workout.templateId,
    ...(workout.name ? { name: workout.name } : {}),
    source,
    localStartDate: localDate(now, timeZone),
    timeZone,
    exercises: workout.exercises.map(({ exerciseId, plannedSets }) => {
      const exercise = content.exercises.find((e) => e.id === exerciseId);
      if (!exercise) throw new Error(`Exercise ${exerciseId} is missing from content`);
      return { exerciseId, plannedSets, equipmentId: exercise.equipmentId };
    }),
  };
}

/**
 * START ØKT: reopens the open Session, or starts one on `workout`. One `rw` transaction
 * over `events`, `outbox` and `deviceSettings`: when a Session is open (checked inside it,
 * so a double tap or two tabs start once) it writes nothing; otherwise it appends
 * `SessionStarted` (UUIDv7 id) with an immutable snapshot of the Workout and its outbox
 * entry. `source` is `"switch"` for a Workout picked with "Bytt ▶" (never advances the rotation). Resolves to the Session id; if a write fails nothing is stored and it rejects.
 */
export async function startOrResumeSession(
  workout: Pick<Workout, "id" | "templateId" | "exercises" | "name">,
  now: Date = new Date(),
  source: SessionSource = "rotation",
): Promise<string> {
  const settings = await db.userSettings.get(USER_SETTINGS_ID);
  const timeZone = settings?.timeZone ?? deviceTimeZone();
  // Read before the write transaction, which must not lock `sets` (a Set write is not a start).
  const activity = await lastActivityBySession();
  return db.transaction("rw", [db.events, db.outbox, db.deviceSettings], async () => {
    // A stale Session is not open: START ØKT starts a new one (AD-18).
    const open = currentOpenSession(await listSessionEvents(), activity, now);
    if (open) return open.id;
    const event = await appendEvent("SessionStarted", snapshotOf(workout, now, timeZone, source), now.toISOString());
    return event.id;
  });
}

/**
 * Finishes a Session with no Sets logged: appends `SessionFinished` with the Session's id,
 * `loggedSetCount: 0` and `finishedAt`, and its outbox entry, in one `rw` transaction.
 * Rejects (writing nothing) when the Session does not exist, is already finished, or has
 * a live Set (that finish is `finishSession`'s).
 */
export async function finishZeroSetSession(sessionId: string, now: Date = new Date()): Promise<void> {
  // `now` is the `finishedAt`: the silent close of a stale Session passes its last activity.
  await db.transaction("rw", [db.events, db.outbox, db.deviceSettings, db.sets], async () => {
    if (!(await db.events.get(["SessionStarted", sessionId]))) {
      throw new Error(`Session ${sessionId} does not exist`);
    }
    if (await db.events.get(["SessionFinished", sessionId])) {
      throw new Error(`Session ${sessionId} is already finished`);
    }
    const sets = await db.sets.where("sessionId").equals(sessionId).toArray();
    if (sets.some((s) => !s.deletedAt)) {
      throw new Error(`Session ${sessionId} has logged Sets`);
    }
    const finishedAt = now.toISOString();
    await appendEvent("SessionFinished", { loggedSetCount: 0, finishedAt }, finishedAt, sessionId);
  });
}

/** What a finish with Sets froze, and what the celebration shows (derived, never stored). */
export interface FinishResult extends SessionFinish {
  /** Every Set ever logged in the Session, tombstones included: the Sets that earned XP. */
  earnedSetCount: number;
  /** The Level after this finish. */
  level: number;
}

/**
 * Finishes a Session with Sets logged: appends `SessionFinished` with the Session's id,
 * `loggedSetCount` (its live Sets, frozen here) and `finishedAt`, and its outbox entry, in
 * one `rw` transaction. Rejects (writing nothing) when the Session does not exist, is
 * already finished, or has no live Set (that finish is `finishZeroSetSession`'s). Resolves
 * after the commit with the frozen finish, the earned Set count and the new Level.
 */
export async function finishSession(sessionId: string, now: Date = new Date()): Promise<FinishResult> {
  return db.transaction("rw", [db.events, db.outbox, db.deviceSettings, db.sets], async () => {
    if (!(await db.events.get(["SessionStarted", sessionId]))) {
      throw new Error(`Session ${sessionId} does not exist`);
    }
    if (await db.events.get(["SessionFinished", sessionId])) {
      throw new Error(`Session ${sessionId} is already finished`);
    }
    const sets = await db.sets.where("sessionId").equals(sessionId).toArray();
    const loggedSetCount = sets.filter((s) => !s.deletedAt).length;
    if (loggedSetCount === 0) {
      throw new Error(`Session ${sessionId} has no logged Sets`);
    }
    const finishedAt = now.toISOString();
    await appendEvent("SessionFinished", { loggedSetCount, finishedAt }, finishedAt, sessionId);
    return {
      loggedSetCount,
      finishedAt,
      earnedSetCount: sets.length,
      level: level(finishesOf(await listSessionEvents())),
    };
  });
}

/**
 * FERDIG on the Finish view: appends one `SessionFeedback` (UUIDv7 id) with the answers
 * given and its outbox entry, in one `rw` transaction. Rejects (writing nothing) when no
 * answer was given or the Session is not finished.
 */
export async function recordSessionFeedback(
  sessionId: string,
  answers: { feeling?: Feeling; energy?: Energy },
  now: Date = new Date(),
): Promise<void> {
  const { feeling, energy } = answers;
  if (!feeling && !energy) throw new Error("No Finish answer to record");
  await db.transaction("rw", [db.events, db.outbox, db.deviceSettings], async () => {
    if (!(await db.events.get(["SessionFinished", sessionId]))) {
      throw new Error(`Session ${sessionId} is not finished`);
    }
    const data: SessionFeedbackData = { sessionId };
    if (feeling) data.feeling = feeling;
    if (energy) data.energy = energy;
    await appendEvent("SessionFeedback", data, now.toISOString());
  });
}

/**
 * Closes a stale Session with no live Set silently: a zero-Set finish at its last activity.
 * Rejects (writing nothing) like `finishZeroSetSession`, e.g. when it has live Sets.
 */
export async function closeStaleZeroSetSession(stale: StaleSession): Promise<void> {
  await finishZeroSetSession(stale.id, new Date(stale.lastActivityAt));
}

/** A stale Session and its live Set count (what Hjem decides on). */
export interface StaleWithSets extends StaleSession {
  liveSetCount: number;
}

/**
 * Live stale Sessions, newest first, with their live Set counts: `undefined` while loading,
 * `[]` when there are none or the local store is unreadable. Re-evaluated when the data
 * changes (not on the clock alone).
 */
export function useStaleSessions(): StaleWithSets[] | undefined {
  return useLiveQuery(async () => {
    try {
      const [events, activity] = await Promise.all([listSessionEvents(), lastActivityBySession()]);
      const stale = staleSessions(events, activity, new Date());
      return await Promise.all(
        stale.map(async (s) => ({
          ...s,
          liveSetCount: (await db.sets.where("sessionId").equals(s.id).toArray()).filter((x) => !x.deletedAt).length,
        })),
      );
    } catch {
      return [];
    }
  }, []);
}

/**
 * Live Session events: `undefined` while loading, `[]` when the local store is unreadable,
 * so it never throws during render.
 */
export function useSessionEvents(): SessionEvent[] | undefined {
  return useLiveQuery(async () => {
    try {
      return await listSessionEvents();
    } catch {
      return [];
    }
  }, []);
}

/**
 * The live open Session (derived, never stored): `undefined` while loading, `null` when
 * there is none (or the local store is unreadable).
 */
export function useOpenSession(): OpenSession | null | undefined {
  return useLiveQuery(async () => {
    try {
      return openSession(await listSessionEvents()) ?? null;
    } catch {
      return null;
    }
  }, []);
}
