import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { validate, version } from "uuid";
import { describe, expect, it, vi } from "vitest";
import { XP_PER_SET, xpTotal } from "@/rules/xp";
import { finishesOf, level } from "@/rules/level";
import { nextWorkout } from "@/rules/rotation";
import { openSession, toRotationHistory } from "@/rules/session";
import { db, SCHEMA_VERSION, type Workout } from "./db";
import { getDeviceId } from "./device";
import { listOutbox } from "./outbox";
import { ensureSeedPlan, loadPlan, updateWorkoutExercises } from "./plan";
import {
  finishSession,
  finishZeroSetSession,
  listSessionEvents,
  recordSessionFeedback,
  startOrResumeSession,
} from "./session";
import { deleteSet, logSet } from "./sets";
import { setNow, withEmptyDb } from "./test-db";
import { ensureUserSettings, updateUserSettings } from "./user-settings";

withEmptyDb();

const isUuidV7 = (id: string) => validate(id) && version(id) === 7;

/** A fresh install: user-settings in Oslo and the seeded plan. Returns Helkropp A and B. */
async function seeded(): Promise<[Workout, Workout]> {
  await ensureUserSettings();
  await updateUserSettings({ timeZone: "Europe/Oslo" });
  await ensureSeedPlan();
  const plan = (await loadPlan())!;
  return [plan.workouts[0], plan.workouts[1]];
}

const sessionCounts = async () => ({
  started: await db.events.where("type").equals("SessionStarted").count(),
  finished: await db.events.where("type").equals("SessionFinished").count(),
  outbox: (await listOutbox()).filter((e) => e.type === "SessionStarted" || e.type === "SessionFinished").length,
});

describe("startOrResumeSession: switch", () => {
  it("stores source switch when a Workout was picked, and rotation by default", async () => {
    const [, b] = await seeded();
    const id = await startOrResumeSession(b, new Date("2026-12-09T18:00:00.000Z"), "switch");
    const [event] = await listSessionEvents();
    expect(event.id).toBe(id);
    expect(event.data).toMatchObject({ workoutId: b.id, source: "switch" });
    expect(event.data).not.toHaveProperty("name");
  });

  it("copies an own Workout's name into the snapshot", async () => {
    const [a] = await seeded();
    await startOrResumeSession({ ...a, name: "Mine armer" }, new Date(), "switch");
    const [event] = await listSessionEvents();
    expect(event.data).toMatchObject({ name: "Mine armer", source: "switch" });
  });
});

describe("startOrResumeSession: first start", () => {
  it("appends one SessionStarted with the immutable snapshot of Helkropp A, and its outbox entry", async () => {
    const [a] = await seeded();
    setNow("2026-12-09T18:00:00.000Z");
    const id = await startOrResumeSession(a);
    const deviceId = await getDeviceId();

    expect(isUuidV7(id)).toBe(true);
    const events = await listSessionEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({
      id,
      type: "SessionStarted",
      occurredAt: "2026-12-09T18:00:00.000Z",
      deviceId,
      schemaVersion: SCHEMA_VERSION,
      data: {
        workoutId: a.id,
        templateId: "workout.full-body-a",
        source: "rotation",
        localStartDate: "2026-12-09",
        timeZone: "Europe/Oslo",
        exercises: [
          { exerciseId: "exercise.bench-press-barbell", plannedSets: 3, equipmentId: "equipment.barbell-bench" },
          { exerciseId: "exercise.squat-barbell", plannedSets: 3, equipmentId: "equipment.squat-rack" },
          { exerciseId: "exercise.shoulder-press-barbell", plannedSets: 3, equipmentId: "equipment.squat-rack" },
          { exerciseId: "exercise.biceps-curl-dumbbell", plannedSets: 3, equipmentId: "equipment.dumbbell-rack" },
          { exerciseId: "exercise.lat-pulldown-machine", plannedSets: 3, equipmentId: "equipment.lat-pulldown-machine" },
          { exerciseId: "exercise.triceps-pushdown-cable", plannedSets: 3, equipmentId: "equipment.cable-machine" },
        ],
      },
    });

    const outbox = await listOutbox();
    expect(outbox.at(-1)).toEqual({
      seq: outbox.length,
      id,
      type: "SessionStarted",
      schemaVersion: SCHEMA_VERSION,
      updatedAt: "2026-12-09T18:00:00.000Z",
      deviceId,
      deletedAt: null,
      data: events[0].data,
    });
    expect(await sessionCounts()).toEqual({ started: 1, finished: 0, outbox: 1 });
  });

  it("the snapshot does not follow later Workout edits", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await db.workouts.put({ ...a, exercises: a.exercises.slice(0, 2) });
    const open = openSession(await listSessionEvents())!;
    expect(open.id).toBe(id);
    expect(open.snapshot.exercises).toHaveLength(6);
  });

  it("localStartDate is the date in the user's zone: 2026-12-09T23:30Z in Oslo is 2026-12-10", async () => {
    const [a] = await seeded();
    await startOrResumeSession(a, new Date("2026-12-09T23:30:00.000Z"));
    const [event] = await listSessionEvents();
    expect(event.occurredAt).toBe("2026-12-09T23:30:00.000Z");
    expect(event.data).toMatchObject({ localStartDate: "2026-12-10", timeZone: "Europe/Oslo" });
  });

  it("an Exercise missing from content stores nothing and rejects", async () => {
    const [a] = await seeded();
    const broken = { ...a, exercises: [...a.exercises, { exerciseId: "exercise.gone", plannedSets: 3 }] };
    await expect(startOrResumeSession(broken)).rejects.toThrow("exercise.gone");
    expect(await sessionCounts()).toEqual({ started: 0, finished: 0, outbox: 0 });
  });
});

describe("startOrResumeSession: resume", () => {
  it("with one open Session it writes nothing and returns the same id", async () => {
    const [a, b] = await seeded();
    const id = await startOrResumeSession(a);
    const outboxBefore = (await listOutbox()).length;
    // Even when asked for another Workout: the open Session is reopened as it was.
    expect(await startOrResumeSession(b)).toBe(id);
    expect(await startOrResumeSession(a)).toBe(id);
    expect(await sessionCounts()).toEqual({ started: 1, finished: 0, outbox: 1 });
    expect((await listOutbox()).length).toBe(outboxBefore);
    expect(openSession(await listSessionEvents())?.snapshot.templateId).toBe("workout.full-body-a");
  });

  it("a double tap (or two tabs) racing starts exactly one Session", async () => {
    const [a] = await seeded();
    const ids = await Promise.all([startOrResumeSession(a), startOrResumeSession(a), startOrResumeSession(a)]);
    expect(new Set(ids).size).toBe(1);
    expect(await sessionCounts()).toEqual({ started: 1, finished: 0, outbox: 1 });
  });

  it("after a finish, START ØKT starts a new Session", async () => {
    const [a] = await seeded();
    const first = await startOrResumeSession(a);
    await finishZeroSetSession(first);
    const second = await startOrResumeSession(a);
    expect(second).not.toBe(first);
    expect(await sessionCounts()).toEqual({ started: 2, finished: 1, outbox: 3 });
  });
});

describe("startOrResumeSession: a write that fails", () => {
  it("stores nothing, rejects, and starts on the next tap", async () => {
    const [a] = await seeded();
    const outboxBefore = (await listOutbox()).length;
    vi.spyOn(db.outbox, "add").mockImplementationOnce(() => Dexie.Promise.reject(new Error("outbox add failed")));
    await expect(startOrResumeSession(a)).rejects.toThrow("outbox add failed");
    expect(await sessionCounts()).toEqual({ started: 0, finished: 0, outbox: 0 });
    expect((await listOutbox()).length).toBe(outboxBefore);

    const id = await startOrResumeSession(a);
    expect(openSession(await listSessionEvents())?.id).toBe(id);
    expect(await sessionCounts()).toEqual({ started: 1, finished: 0, outbox: 1 });
  });

  it("an event put that throws stores nothing either", async () => {
    const [a] = await seeded();
    vi.spyOn(db.events, "add").mockImplementationOnce(() => Dexie.Promise.reject(new Error("event add failed")));
    await expect(startOrResumeSession(a)).rejects.toThrow("event add failed");
    expect(await sessionCounts()).toEqual({ started: 0, finished: 0, outbox: 0 });
  });
});

describe("finishZeroSetSession", () => {
  it("appends SessionFinished with the Session's id, 0 Sets and finishedAt, and its outbox entry", async () => {
    const [a] = await seeded();
    setNow("2026-12-09T18:00:00.000Z");
    const id = await startOrResumeSession(a);
    setNow("2026-12-09T18:02:00.000Z");
    await finishZeroSetSession(id);
    const deviceId = await getDeviceId();

    const finish = await db.events.get(["SessionFinished", id]);
    expect(finish).toEqual({
      id,
      type: "SessionFinished",
      occurredAt: "2026-12-09T18:02:00.000Z",
      deviceId,
      schemaVersion: SCHEMA_VERSION,
      data: { loggedSetCount: 0, finishedAt: "2026-12-09T18:02:00.000Z" },
    });
    // The start is still there under the same id.
    expect((await db.events.get(["SessionStarted", id]))?.type).toBe("SessionStarted");
    expect((await listOutbox()).at(-1)).toMatchObject({
      id,
      type: "SessionFinished",
      updatedAt: "2026-12-09T18:02:00.000Z",
      deletedAt: null,
      data: { loggedSetCount: 0, finishedAt: "2026-12-09T18:02:00.000Z" },
    });
    expect(openSession(await listSessionEvents())).toBeUndefined();
    expect(await sessionCounts()).toEqual({ started: 1, finished: 1, outbox: 2 });
  });

  it("leaves the next Workout as Helkropp A", async () => {
    const [a] = await seeded();
    await finishZeroSetSession(await startOrResumeSession(a));
    const plan = (await loadPlan())!;
    expect(nextWorkout(plan.workouts, toRotationHistory(await listSessionEvents()))?.templateId).toBe(
      "workout.full-body-a",
    );
  });

  it("rejects a second finish for the same id, writing nothing", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await finishZeroSetSession(id);
    await expect(finishZeroSetSession(id)).rejects.toThrow("already finished");
    expect(await sessionCounts()).toEqual({ started: 1, finished: 1, outbox: 2 });
  });

  it("two finishes racing write exactly one", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    const results = await Promise.allSettled([finishZeroSetSession(id), finishZeroSetSession(id)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await sessionCounts()).toEqual({ started: 1, finished: 1, outbox: 2 });
  });

  it("rejects a Session with a logged Set, writing nothing (a finish with Sets is Story 1.10's)", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await logSet({ sessionId: id, exerciseId: "exercise.bench-press-barbell", weightKg: 60, reps: 8 });
    await expect(finishZeroSetSession(id)).rejects.toThrow("has logged Sets");
    expect(await sessionCounts()).toEqual({ started: 1, finished: 0, outbox: 1 });
  });

  it("rejects an unknown Session", async () => {
    await seeded();
    await expect(finishZeroSetSession("no-such-session")).rejects.toThrow("does not exist");
    expect(await sessionCounts()).toEqual({ started: 0, finished: 0, outbox: 0 });
  });
});

/** Logs `count` Sets of Benkpress in the Session; resolves to their ids. */
async function logBench(sessionId: string, count: number): Promise<string[]> {
  const ids: string[] = [];
  for (let n = 0; n < count; n++) {
    ids.push((await logSet({ sessionId, exerciseId: "exercise.bench-press-barbell", weightKg: 60, reps: 8 })).set.id);
  }
  return ids;
}

describe("finishSession", () => {
  it("freezes the live Sets in SessionFinished (id = Session id) with its outbox entry; Nivå 2", async () => {
    const [a] = await seeded();
    setNow("2026-12-09T18:00:00.000Z");
    const id = await startOrResumeSession(a);
    await logBench(id, 18);
    setNow("2026-12-09T18:47:00.000Z");
    const result = await finishSession(id);
    expect(result).toEqual({
      loggedSetCount: 18,
      finishedAt: "2026-12-09T18:47:00.000Z",
      earnedSetCount: 18,
      level: 2,
    });
    expect(await db.events.get(["SessionFinished", id])).toMatchObject({
      id,
      type: "SessionFinished",
      occurredAt: "2026-12-09T18:47:00.000Z",
      deviceId: await getDeviceId(),
      schemaVersion: SCHEMA_VERSION,
      data: { loggedSetCount: 18, finishedAt: "2026-12-09T18:47:00.000Z" },
    });
    expect((await listOutbox()).at(-1)).toMatchObject({
      id,
      type: "SessionFinished",
      data: { loggedSetCount: 18, finishedAt: "2026-12-09T18:47:00.000Z" },
    });
    expect(openSession(await listSessionEvents())).toBeUndefined();
  });

  it("advances the rotation to Helkropp B", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await logBench(id, 1);
    await finishSession(id);
    const plan = (await loadPlan())!;
    expect(nextWorkout(plan.workouts, toRotationHistory(await listSessionEvents()))?.templateId).toBe(
      "workout.full-body-b",
    );
  });

  it("8 logged, 1 deleted: 7 frozen, 8 earned (XP is never taken away)", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    const ids = await logBench(id, 8);
    await deleteSet(ids[3]);
    const result = await finishSession(id);
    expect(result.loggedSetCount).toBe(7);
    expect(result.earnedSetCount).toBe(8);
  });

  it("a later Set edit never changes the finish", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    const ids = await logBench(id, 2);
    await finishSession(id);
    await deleteSet(ids[0]);
    expect((await db.events.get(["SessionFinished", id]))?.data).toMatchObject({ loggedSetCount: 2 });
  });

  it("each finish with Sets adds one Level; a zero-Set finish none", async () => {
    const [a, b] = await seeded();
    const first = await startOrResumeSession(a);
    await logBench(first, 3);
    expect((await finishSession(first)).level).toBe(2);
    await finishZeroSetSession(await startOrResumeSession(b));
    const third = await startOrResumeSession(b);
    await logBench(third, 1);
    expect((await finishSession(third)).level).toBe(3);
  });

  it("rejects a second finish, writing nothing", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await logBench(id, 1);
    await finishSession(id);
    await expect(finishSession(id)).rejects.toThrow("already finished");
    expect(await sessionCounts()).toEqual({ started: 1, finished: 1, outbox: 2 });
  });

  it("two finishes racing write exactly one", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await logBench(id, 1);
    const results = await Promise.allSettled([finishSession(id), finishSession(id)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await sessionCounts()).toEqual({ started: 1, finished: 1, outbox: 2 });
  });

  it("rejects a Session with no live Set (only tombstones), writing nothing", async () => {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await expect(finishSession(id)).rejects.toThrow("no logged Sets");
    const [only] = await logBench(id, 1);
    await deleteSet(only);
    await expect(finishSession(id)).rejects.toThrow("no logged Sets");
    expect(await sessionCounts()).toEqual({ started: 1, finished: 0, outbox: 1 });
  });

  it("rejects an unknown Session", async () => {
    await seeded();
    await expect(finishSession("no-such-session")).rejects.toThrow("does not exist");
  });
});

describe("recordSessionFeedback", () => {
  const feedback = () => db.events.where("type").equals("SessionFeedback").toArray();

  async function finished(): Promise<string> {
    const [a] = await seeded();
    const id = await startOrResumeSession(a);
    await logBench(id, 1);
    await finishSession(id);
    return id;
  }

  it("appends one SessionFeedback (UUIDv7) with the answers and its outbox entry", async () => {
    const id = await finished();
    await recordSessionFeedback(id, { feeling: "passe", energy: "hoy" });
    const [event, ...rest] = await feedback();
    expect(rest).toEqual([]);
    expect(isUuidV7(event.id)).toBe(true);
    expect(event.data).toEqual({ sessionId: id, feeling: "passe", energy: "hoy" });
    expect((await listOutbox()).at(-1)).toMatchObject({
      id: event.id,
      type: "SessionFeedback",
      data: { sessionId: id, feeling: "passe", energy: "hoy" },
    });
  });

  it("one answer alone: the other is left out", async () => {
    const id = await finished();
    await recordSessionFeedback(id, { energy: "lav" });
    expect((await feedback())[0].data).toEqual({ sessionId: id, energy: "lav" });
  });

  it("rejects no answer and an unfinished Session, writing nothing", async () => {
    const id = await finished();
    await expect(recordSessionFeedback(id, {})).rejects.toThrow("No Finish answer");
    const [, b] = (await loadPlan())!.workouts;
    const open = await startOrResumeSession(b);
    await expect(recordSessionFeedback(open, { feeling: "lett" })).rejects.toThrow("not finished");
    expect(await feedback()).toEqual([]);
  });

  it("the Level ignores feedback events", async () => {
    const id = await finished();
    await recordSessionFeedback(id, { feeling: "tung" });
    expect(level(finishesOf(await db.events.toArray()))).toBe(2);
  });
});

describe("startOrResumeSession: stale Sessions (AD-18)", () => {
  it("starts a new Session when the open one has been inactive for over 4 h", async () => {
    const [a] = await seeded();
    setNow("2026-12-09T08:00:00.000Z");
    const first = await startOrResumeSession(a);
    setNow("2026-12-09T12:00:00.000Z");
    expect(await startOrResumeSession(a)).toBe(first);
    setNow("2026-12-09T12:00:01.000Z");
    const second = await startOrResumeSession(a);
    expect(second).not.toBe(first);
    // Stale writes nothing: the first Session is still unfinished.
    expect(await sessionCounts()).toEqual({ started: 2, finished: 0, outbox: 2 });
  });
});

describe("editing a Workout (Story 3.2)", () => {
  it("leaves an open Session's snapshot unchanged, and the next Session uses the new count", async () => {
    const [a] = await seeded();
    setNow("2026-12-09T18:00:00.000Z");
    const id = await startOrResumeSession(a);
    const before = (await listSessionEvents()).find((e) => e.id === id)!;
    const xpBefore = xpTotal(before.data as never);

    await updateWorkoutExercises(a.id, (current) => current.map((e, i) => (i === 0 ? { ...e, plannedSets: 6 } : e)).reverse());

    const after = (await listSessionEvents()).find((e) => e.id === id)!;
    expect(after.data).toEqual(before.data);

    const edited = (await loadPlan())!.workouts[0];
    expect(edited.exercises.some((e) => e.plannedSets === 6)).toBe(true);
    await finishZeroSetSession(id);
    setNow("2026-12-10T18:00:00.000Z");
    const next = await startOrResumeSession(edited);
    const started = (await listSessionEvents()).find((e) => e.id === next)!;
    expect(xpTotal(started.data as never)).toBe(xpBefore + (6 - a.exercises[0].plannedSets) * XP_PER_SET);
  });
});
