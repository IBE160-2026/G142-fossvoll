import { useLiveQuery } from "dexie-react-hooks";
import { v7 as uuidv7 } from "uuid";
import { latestSet, setNumber, validKg, validReps, type SetValues } from "@/rules/logging";
import { stampEditable } from "./clock";
import { db, SCHEMA_VERSION, type SetRecord } from "./db";
import { getDeviceId } from "./device";
import { appendOutbox, toOutboxEntry } from "./outbox";

/** What LOGG SETT writes: the Session, the Exercise and the values. */
export interface LogSetInput extends SetValues {
  sessionId: string;
  exerciseId: string;
}

/** A committed Set and its number: that Exercise's Set count in the Session (derived, not stored). */
export interface LoggedSetResult {
  set: SetRecord;
  number: number;
}

/**
 * LOGG SETT: writes one `Set` (UUIDv7 id) and its outbox entry in one `rw` transaction over
 * `sets`, `outbox`, `events` and `deviceSettings`. Inside it, it rejects (writing nothing)
 * when the Session does not exist or is already finished, or when the values cannot be
 * logged. Resolves only after the commit, so a Set is acknowledged only once it is stored.
 */
export async function logSet(input: LogSetInput, now: Date = new Date()): Promise<LoggedSetResult> {
  const { sessionId, exerciseId, weightKg, reps } = input;
  if (!validKg(weightKg) || !validReps(reps)) throw new Error(`Set values ${weightKg} kg × ${reps} are invalid`);
  return db.transaction("rw", [db.sets, db.outbox, db.events, db.deviceSettings], async () => {
    if (!(await db.events.get(["SessionStarted", sessionId]))) {
      throw new Error(`Session ${sessionId} does not exist`);
    }
    if (await db.events.get(["SessionFinished", sessionId])) {
      throw new Error(`Session ${sessionId} is already finished`);
    }
    const deviceId = await getDeviceId();
    const set: SetRecord = {
      id: uuidv7(),
      sessionId,
      exerciseId,
      weightKg,
      reps,
      loggedAt: now.toISOString(),
      updatedAt: stampEditable(null, now.getTime()),
      deviceId,
      deletedAt: null,
      schemaVersion: SCHEMA_VERSION,
    };
    await db.sets.add(set);
    await appendOutbox(toOutboxEntry("Set", set));
    const number = setNumber(await db.sets.where("sessionId").equals(sessionId).toArray(), exerciseId);
    return { set, number };
  });
}

/** A Session's live Sets, oldest first (by UUIDv7 id). */
export async function listSessionSets(sessionId: string): Promise<SetRecord[]> {
  const sets = await db.sets.where("sessionId").equals(sessionId).toArray();
  return sets.filter((s) => !s.deletedAt).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** The newest live Set of an Exercise in any Session, or `undefined`. */
export async function findLatestSet(exerciseId: string): Promise<SetRecord | undefined> {
  return latestSet(await db.sets.where("exerciseId").equals(exerciseId).toArray());
}

/**
 * A Session's live Sets, oldest first: `undefined` while loading (also right after the id
 * changes), `[]` when there is no Session id or the local store is unreadable, so it never
 * throws during render.
 */
export function useSessionSets(sessionId: string | undefined): SetRecord[] | undefined {
  const result = useLiveQuery(async () => {
    if (!sessionId) return { sessionId, sets: [] };
    try {
      return { sessionId, sets: await listSessionSets(sessionId) };
    } catch {
      return { sessionId, sets: [] };
    }
  }, [sessionId]);
  // A result for an earlier id is not this one's.
  return result && result.sessionId === sessionId ? result.sets : undefined;
}

/**
 * The live newest Set of an Exercise in any Session (the prefill): `undefined` while
 * loading (also right after the id changes), `null` when there is none (or the local store
 * is unreadable).
 */
export function useLatestSet(exerciseId: string | undefined): SetRecord | null | undefined {
  const result = useLiveQuery(async () => {
    if (!exerciseId) return { exerciseId, set: null };
    try {
      return { exerciseId, set: (await findLatestSet(exerciseId)) ?? null };
    } catch {
      return { exerciseId, set: null };
    }
  }, [exerciseId]);
  return result && result.exerciseId === exerciseId ? result.set : undefined;
}
