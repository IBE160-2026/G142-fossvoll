import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { validate, version } from "uuid";
import { describe, expect, it, vi } from "vitest";
import { db, SCHEMA_VERSION, type NudgeAnswerData } from "./db";
import { getDeviceId } from "./device";
import { listOutbox } from "./outbox";
import { ensureSeedPlan, loadPlan } from "./plan";
import { finishSession, finishZeroSetSession, listSessionEvents, startOrResumeSession } from "./session";
import { countEarnedSets, deleteSet, editSet, findLatestSet, listNudgeAnswered, listSessionSets, logSet } from "./sets";
import { setNow, withEmptyDb } from "./test-db";
import { ensureUserSettings } from "./user-settings";
import { content } from "@/content";
import { historyRows } from "@/rules/history";
import { finishesOf, level } from "@/rules/level";
import { localDate } from "@/rules/local-date";
import { mood } from "@/rules/mood";
import { streaks } from "@/rules/streak";
import { countingDates } from "@/rules/weekly-goal";

withEmptyDb();

const BENCH = "exercise.bench-press-barbell";
const SQUAT = "exercise.squat-barbell";

/** A fresh install with an open Session on Helkropp A. Returns its id. */
async function openSession(): Promise<string> {
  await ensureUserSettings();
  await ensureSeedPlan();
  const plan = (await loadPlan())!;
  return startOrResumeSession(plan.workouts[0]);
}

const setOutbox = async () => (await listOutbox()).filter((e) => e.type === "Set");

describe("logSet", () => {
  it("writes the Set and its outbox entry in one commit, and returns its number", async () => {
    const sessionId = await openSession();
    setNow("2026-12-10T18:00:00.000Z");
    const { set, number } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 62.5, reps: 8 });
    const deviceId = await getDeviceId();

    expect(validate(set.id) && version(set.id)).toBe(7);
    expect(number).toBe(1);
    expect(await db.sets.get(set.id)).toEqual({
      id: set.id,
      sessionId,
      exerciseId: BENCH,
      weightKg: 62.5,
      reps: 8,
      loggedAt: "2026-12-10T18:00:00.000Z",
      updatedAt: "2026-12-10T18:00:00.000Z",
      deviceId,
      deletedAt: null,
      schemaVersion: SCHEMA_VERSION,
    });
    expect(await setOutbox()).toEqual([
      expect.objectContaining({
        id: set.id,
        type: "Set",
        schemaVersion: SCHEMA_VERSION,
        updatedAt: "2026-12-10T18:00:00.000Z",
        deviceId,
        deletedAt: null,
        data: { sessionId, exerciseId: BENCH, weightKg: 62.5, reps: 8, loggedAt: "2026-12-10T18:00:00.000Z" },
      }),
    ]);
  });

  it("numbers each Exercise's Sets in the Session; extra Sets keep counting", async () => {
    const sessionId = await openSession();
    const numbers = [];
    for (let i = 0; i < 4; i++)
      numbers.push((await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 })).number);
    numbers.push((await logSet({ sessionId, exerciseId: SQUAT, weightKg: 80, reps: 5 })).number);
    expect(numbers).toEqual([1, 2, 3, 4, 1]);
  });

  it("two taps racing write two Sets, numbered 1 and 2", async () => {
    const sessionId = await openSession();
    const results = await Promise.all([
      logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 }),
      logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 }),
    ]);
    expect(results.map((r) => r.number).sort()).toEqual([1, 2]);
    expect(await db.sets.count()).toBe(2);
    expect(await setOutbox()).toHaveLength(2);
  });

  it("rejects a finished Session, writing nothing", async () => {
    const sessionId = await openSession();
    await finishZeroSetSession(sessionId);
    await expect(logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 })).rejects.toThrow("already finished");
    expect(await db.sets.count()).toBe(0);
    expect(await setOutbox()).toEqual([]);
  });

  it("rejects a missing Session, writing nothing", async () => {
    await openSession();
    await expect(logSet({ sessionId: "no-such-session", exerciseId: BENCH, weightKg: 60, reps: 8 })).rejects.toThrow(
      "does not exist",
    );
    expect(await db.sets.count()).toBe(0);
    expect(await setOutbox()).toEqual([]);
  });

  it("rejects values that cannot be logged", async () => {
    const sessionId = await openSession();
    for (const [weightKg, reps] of [
      [60, 0],
      [60, 7.5],
      [-1, 8],
      [500.5, 8],
      [Number.NaN, 8],
    ]) {
      await expect(logSet({ sessionId, exerciseId: BENCH, weightKg, reps })).rejects.toThrow("invalid");
    }
    expect(await db.sets.count()).toBe(0);
  });

  it("an outbox write that fails rolls the Set back", async () => {
    const sessionId = await openSession();
    vi.spyOn(db.outbox, "add").mockImplementationOnce(() => Dexie.Promise.reject(new Error("outbox add failed")));
    await expect(logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 })).rejects.toThrow("outbox add failed");
    expect(await db.sets.count()).toBe(0);
    expect(await setOutbox()).toEqual([]);
    // The next tap logs.
    expect((await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 })).number).toBe(1);
  });
});

describe("reading Sets", () => {
  it("lists a Session's live Sets oldest first, and finds an Exercise's newest across Sessions", async () => {
    const first = await openSession();
    const a = (await logSet({ sessionId: first, exerciseId: BENCH, weightKg: 55, reps: 10 })).set;
    const b = (await logSet({ sessionId: first, exerciseId: BENCH, weightKg: 60, reps: 8 })).set;
    await db.sets.update(b.id, { deletedAt: "2026-12-10T18:05:00.000Z" });
    expect((await listSessionSets(first)).map((s) => s.id)).toEqual([a.id]);
    expect((await findLatestSet(BENCH))?.id).toBe(a.id);

    await db.events.add({
      id: first,
      type: "SessionFinished",
      occurredAt: "2026-12-10T19:00:00.000Z",
      deviceId: "test",
      schemaVersion: SCHEMA_VERSION,
      data: { loggedSetCount: 1, finishedAt: "2026-12-10T19:00:00.000Z" },
    });
    const plan = (await loadPlan())!;
    const second = await startOrResumeSession(plan.workouts[1]);
    expect(second).not.toBe(first);
    expect(await listSessionSets(second)).toEqual([]);
    const c = (await logSet({ sessionId: second, exerciseId: BENCH, weightKg: 62.5, reps: 6 })).set;
    expect((await findLatestSet(BENCH))?.id).toBe(c.id);
    expect(await findLatestSet(SQUAT)).toBeUndefined();
  });
});

describe("editSet", () => {
  it("writes new values with a later updatedAt and one outbox entry; id, Session, Exercise and loggedAt stay", async () => {
    const sessionId = await openSession();
    setNow("2026-12-10T18:00:00.000Z");
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    setNow("2026-12-10T18:03:00.000Z");
    const edited = await editSet(set.id, { weightKg: 62.5, reps: 8 });
    const deviceId = await getDeviceId();

    const expected = {
      ...set,
      weightKg: 62.5,
      updatedAt: "2026-12-10T18:03:00.000Z",
      deviceId,
    };
    expect(edited).toEqual(expected);
    expect(await db.sets.get(set.id)).toEqual(expected);
    expect(await db.sets.count()).toBe(1);
    const outbox = await setOutbox();
    expect(outbox).toHaveLength(2);
    expect(outbox[1]).toEqual(
      expect.objectContaining({
        id: set.id,
        type: "Set",
        updatedAt: "2026-12-10T18:03:00.000Z",
        deletedAt: null,
        data: { sessionId, exerciseId: BENCH, weightKg: 62.5, reps: 8, loggedAt: "2026-12-10T18:00:00.000Z" },
      }),
    );
  });

  it("stamps updatedAt strictly later, even in the same millisecond", async () => {
    const sessionId = await openSession();
    setNow("2026-12-10T18:00:00.000Z");
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    const first = await editSet(set.id, { weightKg: 60, reps: 9 });
    const second = await editSet(set.id, { weightKg: 60, reps: 10 });
    expect(first.updatedAt).toBe("2026-12-10T18:00:00.001Z");
    expect(second.updatedAt).toBe("2026-12-10T18:00:00.002Z");
  });

  it("an unchanged edit writes nothing", async () => {
    const sessionId = await openSession();
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    expect(await editSet(set.id, { weightKg: 60, reps: 8 })).toEqual(set);
    expect(await db.sets.get(set.id)).toEqual(set);
    expect(await setOutbox()).toHaveLength(1);
  });

  it("rejects invalid values, writing nothing", async () => {
    const sessionId = await openSession();
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    for (const [weightKg, reps] of [
      [60, 0],
      [60, 7.5],
      [-1, 8],
      [500.5, 8],
      [Number.NaN, 8],
    ]) {
      await expect(editSet(set.id, { weightKg, reps })).rejects.toThrow("invalid");
    }
    expect(await db.sets.get(set.id)).toEqual(set);
    expect(await setOutbox()).toHaveLength(1);
  });

  it("rejects a missing or deleted Set, writing nothing", async () => {
    const sessionId = await openSession();
    await expect(editSet("no-such-set", { weightKg: 60, reps: 8 })).rejects.toThrow("does not exist");
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    const tombstone = await deleteSet(set.id);
    await expect(editSet(set.id, { weightKg: 62.5, reps: 8 })).rejects.toThrow("already deleted");
    expect(await db.sets.get(set.id)).toEqual(tombstone);
    expect(await setOutbox()).toHaveLength(2);
  });

  it("an outbox write that fails rolls the edit back", async () => {
    const sessionId = await openSession();
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    vi.spyOn(db.outbox, "add").mockImplementationOnce(() => Dexie.Promise.reject(new Error("outbox add failed")));
    await expect(editSet(set.id, { weightKg: 62.5, reps: 8 })).rejects.toThrow("outbox add failed");
    expect(await db.sets.get(set.id)).toEqual(set);
    expect(await setOutbox()).toHaveLength(1);
  });
});

describe("deleteSet", () => {
  it("writes a tombstone (row kept) and its outbox entry; the Set leaves the live lists", async () => {
    const sessionId = await openSession();
    setNow("2026-12-10T18:00:00.000Z");
    const a = (await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 })).set;
    setNow("2026-12-10T18:01:00.000Z");
    const b = (await logSet({ sessionId, exerciseId: BENCH, weightKg: 62.5, reps: 8 })).set;
    setNow("2026-12-10T18:05:00.000Z");
    const tombstone = await deleteSet(b.id);
    const deviceId = await getDeviceId();

    const expected = {
      ...b,
      updatedAt: "2026-12-10T18:05:00.000Z",
      deletedAt: "2026-12-10T18:05:00.000Z",
      deviceId,
    };
    expect(tombstone).toEqual(expected);
    expect(await db.sets.get(b.id)).toEqual(expected);
    expect(await db.sets.count()).toBe(2);
    const outbox = await setOutbox();
    expect(outbox).toHaveLength(3);
    expect(outbox[2]).toEqual(
      expect.objectContaining({
        id: b.id,
        type: "Set",
        updatedAt: "2026-12-10T18:05:00.000Z",
        deletedAt: "2026-12-10T18:05:00.000Z",
        data: { sessionId, exerciseId: BENCH, weightKg: 62.5, reps: 8, loggedAt: "2026-12-10T18:01:00.000Z" },
      }),
    );
    expect((await listSessionSets(sessionId)).map((s) => s.id)).toEqual([a.id]);
    expect((await findLatestSet(BENCH))?.id).toBe(a.id);
    // The next Set is number 2 again.
    expect((await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 })).number).toBe(2);
  });

  it("stamps updatedAt strictly later than the last write", async () => {
    const sessionId = await openSession();
    setNow("2026-12-10T18:00:00.000Z");
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    const tombstone = await deleteSet(set.id);
    expect(tombstone.updatedAt).toBe("2026-12-10T18:00:00.001Z");
    expect(tombstone.deletedAt).toBe("2026-12-10T18:00:00.001Z");
  });

  it("rejects a missing or already-deleted Set, writing nothing", async () => {
    const sessionId = await openSession();
    await expect(deleteSet("no-such-set")).rejects.toThrow("does not exist");
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    const tombstone = await deleteSet(set.id);
    await expect(deleteSet(set.id)).rejects.toThrow("already deleted");
    expect(await db.sets.get(set.id)).toEqual(tombstone);
    expect(await setOutbox()).toHaveLength(2);
    expect(await db.sets.count()).toBe(1);
  });

  it("an outbox write that fails rolls the delete back", async () => {
    const sessionId = await openSession();
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    vi.spyOn(db.outbox, "add").mockImplementationOnce(() => Dexie.Promise.reject(new Error("outbox add failed")));
    await expect(deleteSet(set.id)).rejects.toThrow("outbox add failed");
    expect(await db.sets.get(set.id)).toEqual(set);
    expect(await setOutbox()).toHaveLength(1);
  });
});

describe("countEarnedSets", () => {
  it("counts every Set ever logged in the Session, tombstones and extra Sets included", async () => {
    const sessionId = await openSession();
    expect(await countEarnedSets(sessionId)).toBe(0);
    const logged = [];
    for (let k = 0; k < 4; k++) {
      logged.push((await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 })).set);
    }
    await logSet({ sessionId, exerciseId: SQUAT, weightKg: 80, reps: 5 });
    expect(await countEarnedSets(sessionId)).toBe(5);
    await deleteSet(logged[0].id);
    await editSet(logged[1].id, { weightKg: 62.5, reps: 8 });
    expect(await countEarnedSets(sessionId)).toBe(5);
    expect(await listSessionSets(sessionId)).toHaveLength(4);
  });

  it("counts only that Session's Sets", async () => {
    const sessionId = await openSession();
    await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    expect(await countEarnedSets("another-session")).toBe(0);
  });
});

describe("fixing a past Session (AR-14)", () => {
  it("never changes Level, counting dates, Streak, Mood, the finish count or the Session's XP", async () => {
    const sessionId = await openSession();
    const first = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    const second = await logSet({ sessionId, exerciseId: SQUAT, weightKg: 80, reps: 5 });
    await finishSession(sessionId);
    const goals = [{ weeklyGoal: 1, effectiveFromWeek: "2020-W01" }];
    const read = async () => {
      const events = await listSessionEvents();
      const dates = countingDates(events);
      const today = localDate(new Date(), "UTC");
      const earned = new Map([[sessionId, await countEarnedSets(sessionId)]]);
      return {
        level: level(finishesOf(events)),
        dates,
        streak: streaks(dates, goals, today),
        mood: mood(dates, "2020-W01", today),
        finishes: finishesOf(events),
        rows: historyRows(events, earned, content),
      };
    };
    const before = await read();
    expect(before.rows[0]!.xp).toBe(2 * 15 + 50);
    await editSet(first.set.id, { weightKg: 62.5, reps: 8 });
    await deleteSet(second.set.id);
    expect(await read()).toEqual(before);
  });
});

describe("Effort on a Set", () => {
  it("is stored with the scale it was logged with; an unrated Set has no effort field", async () => {
    const sessionId = await openSession();
    const rated = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8, effort: { scale: "rpe", value: 8.5 } });
    const plain = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8 });
    expect((await db.sets.get(rated.set.id))?.effort).toEqual({ scale: "rpe", value: 8.5 });
    expect("effort" in (await db.sets.get(plain.set.id))!).toBe(false);
    expect((await setOutbox()).find((e) => e.id === rated.set.id)?.data).toMatchObject({ effort: { scale: "rpe", value: 8.5 } });
  });

  it("rejects an invalid effort and writes nothing", async () => {
    const sessionId = await openSession();
    const before = await db.outbox.count();
    await expect(
      logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8, effort: { scale: "one-to-ten", value: 7.5 } }),
    ).rejects.toThrow("effort");
    expect(await db.sets.count()).toBe(0);
    expect(await db.outbox.count()).toBe(before);
  });

  it("is kept when the Set is edited, and each Set keeps its own scale", async () => {
    const sessionId = await openSession();
    const { set } = await logSet({ sessionId, exerciseId: BENCH, weightKg: 60, reps: 8, effort: { scale: "light-medium-heavy", value: "heavy" } });
    await ensureUserSettings();
    const edited = await editSet(set.id, { weightKg: 62.5, reps: 8 });
    expect(edited.effort).toEqual({ scale: "light-medium-heavy", value: "heavy" });
  });
});

describe("a nudge answer with Set 1", () => {
  const nudge = { previousKg: 60, suggestedKg: 62.5 };
  const answers = async () =>
    (await db.events.where("type").equals("NudgeAnswer").toArray()).map((e) => e.data as NudgeAnswerData);

  it("is written with the Set, as step at the suggested weight", async () => {
    const sessionId = await openSession();
    await logSet({ sessionId, exerciseId: SQUAT, weightKg: 62.5, reps: 5, nudge });
    expect(await answers()).toEqual([{ sessionId, exerciseId: SQUAT, previousKg: 60, suggestedKg: 62.5, choice: "step" }]);
    expect((await listOutbox()).filter((e) => e.type === "NudgeAnswer")).toHaveLength(1);
  });

  it("is keep at any other weight", async () => {
    const sessionId = await openSession();
    await logSet({ sessionId, exerciseId: SQUAT, weightKg: 60, reps: 5, nudge });
    await logSet({ sessionId, exerciseId: BENCH, weightKg: 65, reps: 5, nudge });
    expect((await answers()).map((a) => a.choice)).toEqual(["keep", "keep"]);
  });

  it("counts only for its own Session: after Behold, the next Session can nudge again", async () => {
    const sessionId = await openSession();
    await logSet({ sessionId, exerciseId: SQUAT, weightKg: 60, reps: 5, nudge });
    expect(await listNudgeAnswered(sessionId)).toEqual(new Set([SQUAT]));
    await finishSession(sessionId);
    const next = await openSession();
    expect(next).not.toBe(sessionId);
    expect(await listNudgeAnswered(next)).toEqual(new Set());
  });

  it("is written once per Session and Exercise, even for two quick taps", async () => {
    const sessionId = await openSession();
    await Promise.all([
      logSet({ sessionId, exerciseId: SQUAT, weightKg: 62.5, reps: 5, nudge }),
      logSet({ sessionId, exerciseId: SQUAT, weightKg: 62.5, reps: 5, nudge }),
    ]);
    expect(await answers()).toHaveLength(1);
    expect(await db.sets.count()).toBe(2);
  });

  it("is rolled back with the Set when the write fails", async () => {
    const sessionId = await openSession();
    const before = await db.outbox.count();
    vi.spyOn(db.outbox, "add").mockResolvedValueOnce(1).mockRejectedValueOnce(new Error("outbox add failed"));
    await expect(logSet({ sessionId, exerciseId: SQUAT, weightKg: 62.5, reps: 5, nudge })).rejects.toThrow();
    expect(await db.sets.count()).toBe(0);
    expect(await answers()).toEqual([]);
    vi.restoreAllMocks();
    expect(await db.outbox.count()).toBe(before);
  });
});
