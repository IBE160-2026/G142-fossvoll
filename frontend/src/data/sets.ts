import { useLiveQuery } from "dexie-react-hooks";
import { v7 as uuidv7 } from "uuid";
import { validEffort, type Effort } from "@/rules/effort-scale";
import { latestSet, setNumber, validKg, validReps, type SetValues } from "@/rules/logging";
import { stampEditable } from "./clock";
import { appendEvent } from "./events";
import { db, SCHEMA_VERSION, type EventRecord, type NudgeAnswerData, type SetRecord } from "./db";
import { getDeviceId } from "./device";
import { appendOutbox, toOutboxEntry } from "./outbox";
import { recordData, writeEditable } from "./records";

/** What LOGG SETT writes: the Session, the Exercise and the values. */
export interface LogSetInput extends SetValues {
  sessionId: string;
  exerciseId: string;
  /** Optional rating; omitted when the User did not choose one. */
  effort?: Effort;
  /** A progression nudge shown for this Set: its answer is written with it (once per Session and Exercise). */
  nudge?: { previousKg: number; suggestedKg: number };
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
  const { sessionId, exerciseId, weightKg, reps, effort, nudge } = input;
  if (!validKg(weightKg) || !validReps(reps)) throw new Error(`Set values ${weightKg} kg × ${reps} are invalid`);
  if (effort !== undefined && !validEffort(effort)) throw new Error("Set effort is invalid");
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
      ...(effort ? { effort } : {}),
      updatedAt: stampEditable(null, now.getTime()),
      deviceId,
      deletedAt: null,
      schemaVersion: SCHEMA_VERSION,
    };
    await db.sets.add(set);
    await appendOutbox(toOutboxEntry("Set", set));
    if (nudge && !(await findNudgeAnswer(sessionId, exerciseId))) {
      await appendEvent(
        "NudgeAnswer",
        { sessionId, exerciseId, ...nudge, choice: weightKg === nudge.suggestedKg ? "step" : "keep" },
        set.loggedAt,
      );
    }
    const number = setNumber(await db.sets.where("sessionId").equals(sessionId).toArray(), exerciseId);
    return { set, number };
  });
}

/** The Session's answer to the nudge for an Exercise, if any. */
async function findNudgeAnswer(sessionId: string, exerciseId: string): Promise<EventRecord<"NudgeAnswer"> | undefined> {
  const answers = (await db.events.where("type").equals("NudgeAnswer").toArray()) as EventRecord<"NudgeAnswer">[];
  return answers.find((a) => a.data.sessionId === sessionId && a.data.exerciseId === exerciseId);
}

/** The Exercises a Session has answered a nudge for (an answer in another Session never counts). */
export async function listNudgeAnswered(sessionId: string | undefined): Promise<Set<string>> {
  const answers = (await db.events.where("type").equals("NudgeAnswer").toArray()) as EventRecord<"NudgeAnswer">[];
  return new Set(answers.filter((a) => a.data.sessionId === sessionId).map((a) => a.data.exerciseId));
}

/** The Exercises a Session has answered a nudge for, live: `undefined` while loading. */
export function useNudgeAnswers(sessionId: string | undefined): ReadonlySet<string> | undefined {
  const result = useLiveQuery(async () => {
    try {
      return { sessionId, ids: await listNudgeAnswered(sessionId) };
    } catch {
      return { sessionId, ids: new Set<string>() };
    }
  }, [sessionId]);
  return result && result.sessionId === sessionId ? result.ids : undefined;
}

export type { NudgeAnswerData };

/** The stored Set, or a throw when there is none or it is a tombstone (call inside the write). */
function liveSet(id: string, prev: SetRecord | undefined): SetRecord {
  if (!prev) throw new Error(`Set ${id} does not exist`);
  if (prev.deletedAt) throw new Error(`Set ${id} is already deleted`);
  return prev;
}

/**
 * Endre sett: new kg and reps for a stored Set, last-write-wins. Writes the Set (same id,
 * Session, Exercise and `loggedAt`; a later `updatedAt`, this device) and its outbox entry
 * in one `rw` transaction and resolves after the commit with the stored Set. Unchanged
 * values write nothing. Rejects, writing nothing, invalid values and a missing or deleted Set.
 */
export async function editSet(id: string, values: SetValues): Promise<SetRecord> {
  const { weightKg, reps } = values;
  if (!validKg(weightKg) || !validReps(reps)) throw new Error(`Set values ${weightKg} kg × ${reps} are invalid`);
  const stored = await writeEditable<SetRecord>({
    table: db.sets,
    type: "Set",
    id,
    build: (prev) => {
      const set = liveSet(id, prev);
      if (set.weightKg === weightKg && set.reps === reps) return undefined;
      return { ...recordData(set), weightKg, reps };
    },
  });
  return stored!;
}

/**
 * Slett sett: a tombstone (`deletedAt`, the row is kept), never a hard delete. Writes it
 * and its outbox entry in one `rw` transaction and resolves after the commit with the
 * stored tombstone. Rejects, writing nothing, a missing or already-deleted Set.
 */
export async function deleteSet(id: string): Promise<SetRecord> {
  const stored = await writeEditable<SetRecord>({
    table: db.sets,
    type: "Set",
    id,
    tombstone: true,
    build: (prev) => recordData(liveSet(id, prev)),
  });
  return stored!;
}

/** A Session's live Sets, oldest first (by UUIDv7 id). */
export async function listSessionSets(sessionId: string): Promise<SetRecord[]> {
  const sets = await db.sets.where("sessionId").equals(sessionId).toArray();
  return sets.filter((s) => !s.deletedAt).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * How many Sets were ever logged in a Session, tombstones included: the Sets that earned XP.
 * XP is never taken away, so a deleted Set still counts.
 */
export async function countEarnedSets(sessionId: string): Promise<number> {
  return db.sets.where("sessionId").equals(sessionId).count();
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

/**
 * The live count of a Session's earned Sets (every Set ever logged in it, tombstones
 * included): `undefined` while loading (also right after the id changes), 0 when there is no
 * Session id or the local store is unreadable.
 */
export function useEarnedSetCount(sessionId: string | undefined): number | undefined {
  const result = useLiveQuery(async () => {
    if (!sessionId) return { sessionId, count: 0 };
    try {
      return { sessionId, count: await countEarnedSets(sessionId) };
    } catch {
      return { sessionId, count: 0 };
    }
  }, [sessionId]);
  return result && result.sessionId === sessionId ? result.count : undefined;
}

/** Earned Sets (tombstones included) per Session id, live: `undefined` while loading. */
export function useEarnedSetCounts(): ReadonlyMap<string, number> | undefined {
  return useLiveQuery(async () => {
    const counts = new Map<string, number>();
    try {
      await db.sets.each((set) => counts.set(set.sessionId, (counts.get(set.sessionId) ?? 0) + 1));
    } catch {
      // An unreadable store shows the history without XP from Sets.
    }
    return counts;
  }, []);
}

/** Every live Set of every Session, live: `undefined` while loading (the progress charts read it). */
export function useLiveSets(): SetRecord[] | undefined {
  return useLiveQuery(async () => {
    try {
      return (await db.sets.toArray()).filter((s) => !s.deletedAt);
    } catch {
      return [];
    }
  }, []);
}
