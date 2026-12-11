import { useLiveQuery } from "dexie-react-hooks";
import { content } from "@/content";
import type { Energy, Feeling } from "@/rules/finish";
import { finishesOf, level } from "@/rules/level";
import { localDate } from "@/rules/local-date";
import {
  openSession,
  type OpenSession,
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

/** The snapshot of a Workout at the start: Exercises in Workout order, Equipment from `content/`. */
function snapshotOf(
  workout: Pick<Workout, "id" | "templateId" | "exercises">,
  now: Date,
  timeZone: string,
): SessionSnapshot {
  return {
    workoutId: workout.id,
    templateId: workout.templateId,
    source: "rotation",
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
 * entry. Resolves to the Session id; if a write fails nothing is stored and it rejects.
 */
export async function startOrResumeSession(
  workout: Pick<Workout, "id" | "templateId" | "exercises">,
  now: Date = new Date(),
): Promise<string> {
  const settings = await db.userSettings.get(USER_SETTINGS_ID);
  const timeZone = settings?.timeZone ?? deviceTimeZone();
  return db.transaction("rw", [db.events, db.outbox, db.deviceSettings], async () => {
    const open = openSession(await listSessionEvents());
    if (open) return open.id;
    const event = await appendEvent("SessionStarted", snapshotOf(workout, now, timeZone), now.toISOString());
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
