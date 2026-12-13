import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { validate, version } from "uuid";
import { describe, expect, it, vi } from "vitest";
import { content, SEED_SPLIT_ID } from "@/content";
import { db, SCHEMA_VERSION } from "./db";
import { getDeviceId } from "./device";
import { appendEvent, listEvents } from "./events";
import { listOutbox } from "./outbox";
import { changeSplit, createOwnWorkout, createSplit, ensureSeedPlan, loadPlan, updateWorkoutExercises } from "./plan";
import { setNow, withEmptyDb } from "./test-db";
import { ensureUserSettings, updateUserSettings, USER_SETTINGS_ID } from "./user-settings";

withEmptyDb();

const isUuidV7 = (id: string) => validate(id) && version(id) === 7;
const counts = async () => ({
  splits: await db.splits.count(),
  workouts: await db.workouts.count(),
  events: await db.events.count(),
  outbox: await db.outbox.count(),
});

describe("ensureSeedPlan: first start (empty DB)", () => {
  it("seeds Helkropp A/B: SplitChosen, Split, 2 Workouts and activeSplitId, each with an outbox entry", async () => {
    setNow("2026-12-09T18:00:00.000Z");
    await ensureUserSettings();
    const splitId = await ensureSeedPlan();
    const deviceId = await getDeviceId();

    expect(isUuidV7(splitId)).toBe(true);
    const settings = await db.userSettings.get(USER_SETTINGS_ID);
    expect(settings?.activeSplitId).toBe(splitId);

    const split = await db.splits.get(splitId);
    expect(split).toEqual({
      id: splitId,
      templateId: SEED_SPLIT_ID,
      updatedAt: "2026-12-09T18:00:00.000Z",
      deviceId,
      deletedAt: null,
      schemaVersion: SCHEMA_VERSION,
    });

    const workouts = await db.workouts.where("splitId").equals(splitId).sortBy("position");
    const template = content.splits.find((s) => s.id === SEED_SPLIT_ID)!;
    expect(workouts.map((w) => [w.position, w.templateId])).toEqual([
      [0, "workout.full-body-a"],
      [1, "workout.full-body-b"],
    ]);
    for (const [i, w] of workouts.entries()) {
      expect(isUuidV7(w.id)).toBe(true);
      expect(w.exercises).toEqual(template.workouts[i].exercises);
      expect(w).toMatchObject({ deviceId, deletedAt: null, schemaVersion: SCHEMA_VERSION });
    }

    const [event] = await listEvents("SplitChosen");
    expect(await db.events.count()).toBe(1);
    expect(isUuidV7(event.id)).toBe(true);
    expect(event).toEqual({
      id: event.id,
      type: "SplitChosen",
      occurredAt: "2026-12-09T18:00:00.000Z",
      deviceId,
      schemaVersion: SCHEMA_VERSION,
      data: { splitId, templateId: SEED_SPLIT_ID },
    });

    // user-settings (first start) + Split + 2 Workouts + event + user-settings update:
    // the event comes after the records it references.
    const outbox = await listOutbox();
    expect(outbox.map((e) => [e.type, e.id])).toEqual([
      ["UserSettings", USER_SETTINGS_ID],
      ["Split", splitId],
      ["Workout", workouts[0].id],
      ["Workout", workouts[1].id],
      ["SplitChosen", event.id],
      ["UserSettings", USER_SETTINGS_ID],
    ]);
    expect(outbox[4]).toEqual({
      seq: 5,
      id: event.id,
      type: "SplitChosen",
      schemaVersion: SCHEMA_VERSION,
      updatedAt: event.occurredAt,
      deviceId,
      deletedAt: null,
      data: { splitId, templateId: SEED_SPLIT_ID },
    });
    expect(outbox[1].data).toEqual({ templateId: SEED_SPLIT_ID });
    expect(outbox[2].data).toEqual({
      splitId,
      templateId: "workout.full-body-a",
      position: 0,
      exercises: template.workouts[0].exercises,
    });
    expect(outbox[5].data).toMatchObject({ activeSplitId: splitId });
    expect(outbox[5].updatedAt).toBe(settings!.updatedAt);
  });

  it("creates user-settings too when app start has not yet", async () => {
    const splitId = await ensureSeedPlan();
    expect((await db.userSettings.get(USER_SETTINGS_ID))?.activeSplitId).toBe(splitId);
    expect((await db.userSettings.get(USER_SETTINGS_ID))?.timeZone).toBeTruthy();
  });
});

describe("ensureSeedPlan: later starts", () => {
  it("writes nothing when activeSplitId is set", async () => {
    await ensureUserSettings();
    const first = await ensureSeedPlan();
    const before = await counts();
    expect(await ensureSeedPlan()).toBe(first);
    expect(await counts()).toEqual(before);
  });

  it("two tabs starting together seed exactly one Split and 2 Workouts", async () => {
    await ensureUserSettings();
    const [a, b] = await Promise.all([ensureSeedPlan(), ensureSeedPlan()]);
    expect(a).toBe(b);
    expect(await counts()).toEqual({ splits: 1, workouts: 2, events: 1, outbox: 6 });
  });
});

describe("ensureSeedPlan: a write that fails", () => {
  it("stores nothing, rejects, and seeds on the next start", async () => {
    await ensureUserSettings();
    const before = await counts();
    const settingsBefore = await db.userSettings.get(USER_SETTINGS_ID);
    vi.spyOn(db.workouts, "put").mockRejectedValueOnce(new Error("workout put failed"));

    await expect(ensureSeedPlan()).rejects.toThrow("workout put failed");
    expect(await counts()).toEqual(before);
    expect(await db.userSettings.get(USER_SETTINGS_ID)).toEqual(settingsBefore);
    expect(await loadPlan()).toBeNull();

    // Retried on the next start.
    const splitId = await ensureSeedPlan();
    expect((await loadPlan())?.split.id).toBe(splitId);
    expect(await counts()).toEqual({ splits: 1, workouts: 2, events: 1, outbox: 6 });
  });

  it("rolls back when the settings update fails last", async () => {
    await ensureUserSettings();
    // The Split, Workout and event entries go in; the last one (user-settings) fails.
    const add = db.outbox.add.bind(db.outbox);
    let calls = 0;
    vi.spyOn(db.outbox, "add").mockImplementation((entry) =>
      ++calls < 5 ? add(entry) : Dexie.Promise.reject(new Error("outbox add failed")),
    );
    await expect(ensureSeedPlan()).rejects.toThrow("outbox add failed");
    expect(calls).toBe(5);
    expect(await counts()).toEqual({ splits: 0, workouts: 0, events: 0, outbox: 1 });
  });
});

describe("loadPlan", () => {
  it("is null before the seed", async () => {
    await ensureUserSettings();
    expect(await loadPlan()).toBeNull();
  });

  it("gives the active Split and its live Workouts in position order", async () => {
    await ensureUserSettings();
    const splitId = await ensureSeedPlan();
    const plan = (await loadPlan())!;
    expect(plan.split.id).toBe(splitId);
    expect(plan.settings.activeSplitId).toBe(splitId);
    expect(plan.workouts.map((w) => w.templateId)).toEqual(["workout.full-body-a", "workout.full-body-b"]);

    // Tombstoned Workouts and Workouts of other Splits are left out.
    const [a] = plan.workouts;
    await db.workouts.put({ ...a, deletedAt: "2026-12-09T19:00:00.000Z" });
    await db.workouts.put({ ...a, id: "other", splitId: "other-split" });
    expect((await loadPlan())!.workouts.map((w) => w.templateId)).toEqual(["workout.full-body-b"]);
  });
});

describe("appendEvent", () => {
  it("writes the event and its outbox entry with occurredAt as updatedAt", async () => {
    const event = await appendEvent("SplitChosen", { splitId: "s", templateId: SEED_SPLIT_ID }, "2026-12-09T10:00:00.000Z");
    expect(await db.events.get(["SplitChosen", event.id])).toEqual(event);
    expect(await listOutbox()).toEqual([
      expect.objectContaining({ id: event.id, type: "SplitChosen", updatedAt: "2026-12-09T10:00:00.000Z", deletedAt: null }),
    ]);
  });

  it("joins the caller's transaction and rolls back with it", async () => {
    await getDeviceId();
    await expect(
      db.transaction("rw", db.events, db.outbox, db.deviceSettings, async () => {
        await appendEvent("SplitChosen", { splitId: "s", templateId: SEED_SPLIT_ID });
        throw new Error("caller failed");
      }),
    ).rejects.toThrow("caller failed");
    expect(await db.events.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });
});

describe("updateUserSettings keeps other fields", () => {
  it("a time zone change keeps activeSplitId", async () => {
    await ensureUserSettings();
    const splitId = await ensureSeedPlan();
    const record = await updateUserSettings({ timeZone: "Asia/Tokyo" });
    expect(record).toMatchObject({ timeZone: "Asia/Tokyo", activeSplitId: splitId });
    expect((await listOutbox()).at(-1)?.data).toEqual({ timeZone: "Asia/Tokyo", activeSplitId: splitId });
  });
});

describe("createSplit", () => {
  const ppl = content.splits.find((s) => s.id === "split.push-pull-legs")!;
  const asNew = () => ({
    templateId: ppl.id,
    workouts: ppl.workouts.map((w) => ({ templateId: w.id, exercises: w.exercises })),
  });

  it("writes the chosen Split, its 3 Workouts, SplitChosen and activeSplitId (no seed plan)", async () => {
    await ensureUserSettings();
    const splitId = await createSplit(asNew());
    expect(await counts()).toEqual({ splits: 1, workouts: 3, events: 1, outbox: 7 });
    const plan = (await loadPlan())!;
    expect(plan.split).toMatchObject({ id: splitId, templateId: "split.push-pull-legs" });
    expect(plan.workouts.map((w) => w.templateId)).toEqual(["workout.push", "workout.pull", "workout.legs"]);
    expect((await listEvents("SplitChosen")).map((e) => e.data)).toEqual([{ splitId, templateId: "split.push-pull-legs" }]);
  });

  it("writes nothing when a Split is already active, and rejects an empty Workout", async () => {
    await ensureUserSettings();
    const first = await createSplit(asNew());
    const before = await counts();
    expect(await createSplit(asNew())).toBe(first);
    expect(await counts()).toEqual(before);
    await expect(createSplit({ templateId: "x", workouts: [{ templateId: "y", exercises: [] }] })).rejects.toThrow();
  });

  it("a failed write stores nothing and the next call retries", async () => {
    await ensureUserSettings();
    const before = await counts();
    vi.spyOn(db.workouts, "put").mockRejectedValueOnce(new Error("workout put failed"));
    await expect(createSplit(asNew())).rejects.toThrow("workout put failed");
    expect(await counts()).toEqual(before);
    await createSplit(asNew());
    expect((await counts()).workouts).toBe(3);
  });
});

describe("updateWorkoutExercises", () => {
  it("removes and adds an Exercise: a Workout record write with an outbox entry", async () => {
    await ensureUserSettings();
    await ensureSeedPlan();
    const [a] = (await loadPlan())!.workouts;
    const outboxBefore = await db.outbox.count();

    await updateWorkoutExercises(a.id, (cur) => cur.filter((e) => e.exerciseId !== "exercise.squat-barbell"));
    let stored = (await db.workouts.get(a.id))!;
    expect(stored.exercises.map((e) => e.exerciseId)).not.toContain("exercise.squat-barbell");
    expect(stored.exercises).toHaveLength(5);
    expect(stored.updatedAt > a.updatedAt).toBe(true);

    await updateWorkoutExercises(a.id, (cur) => [...cur, { exerciseId: "exercise.squat-barbell", plannedSets: 3 }]);
    stored = (await db.workouts.get(a.id))!;
    expect(stored.exercises.at(-1)).toEqual({ exerciseId: "exercise.squat-barbell", plannedSets: 3 });
    expect(stored).toMatchObject({ splitId: a.splitId, templateId: a.templateId, position: a.position });
    expect(await db.outbox.count()).toBe(outboxBefore + 2);
    expect((await listOutbox()).at(-1)).toMatchObject({ id: a.id, type: "Workout" });
  });

  it("keeps at least one Exercise and writes nothing for an unchanged list or a missing Workout", async () => {
    await ensureUserSettings();
    await ensureSeedPlan();
    const [a] = (await loadPlan())!.workouts;
    const before = await db.outbox.count();
    await expect(updateWorkoutExercises(a.id, () => [])).rejects.toThrow();
    await updateWorkoutExercises(a.id, (cur) => [...cur]);
    await expect(updateWorkoutExercises("nope", (cur) => [...cur])).rejects.toThrow();
    expect(await db.outbox.count()).toBe(before);
    expect((await db.workouts.get(a.id))!.exercises).toHaveLength(6);
  });
});

describe("createOwnWorkout", () => {
  const one = [{ exerciseId: "exercise.squat-barbell", plannedSets: 3 }];

  it("saves an own Workout outside the Split with an outbox entry", async () => {
    await ensureUserSettings();
    await ensureSeedPlan();
    const before = await loadPlan();
    const outboxBefore = await db.outbox.count();
    const id = await createOwnWorkout({ name: "  Bein og skuldre ", exercises: one });
    expect(isUuidV7(id)).toBe(true);
    const plan = (await loadPlan())!;
    expect(plan.workouts.map((w) => w.id)).toEqual(before!.workouts.map((w) => w.id));
    expect(plan.ownWorkouts).toHaveLength(1);
    expect(plan.ownWorkouts[0]).toMatchObject({ id, splitId: "", name: "Bein og skuldre", exercises: one });
    expect(await db.outbox.count()).toBe(outboxBefore + 1);
    expect((await listOutbox()).at(-1)).toMatchObject({ id, type: "Workout" });
  });

  it("rejects an invalid name or no Exercise and writes nothing", async () => {
    await ensureUserSettings();
    const before = await counts();
    await expect(createOwnWorkout({ name: "   ", exercises: one })).rejects.toThrow();
    await expect(createOwnWorkout({ name: "x".repeat(41), exercises: one })).rejects.toThrow();
    await expect(createOwnWorkout({ name: "Ok", exercises: [] })).rejects.toThrow();
    expect(await counts()).toEqual(before);
  });

  it("edits through updateWorkoutExercises", async () => {
    await ensureUserSettings();
    await ensureSeedPlan();
    const id = await createOwnWorkout({ name: "Min", exercises: one });
    await updateWorkoutExercises(id, (cur) => [...cur, { exerciseId: "exercise.bench-press-barbell", plannedSets: 3 }]);
    expect((await loadPlan())!.ownWorkouts[0].exercises).toHaveLength(2);
  });
});

describe("changeSplit (Endre mål)", () => {
  const template = (id: string) => {
    const t = content.splits.find((s) => s.id === id)!;
    return { templateId: t.id, workouts: t.workouts.map((w) => ({ templateId: w.id, exercises: w.exercises })) };
  };

  it("makes a new Split active and keeps the old Split, its Workouts and history", async () => {
    await ensureUserSettings();
    const first = await createSplit(template("split.push-pull-legs"));
    const second = await changeSplit(template("split.upper-lower"));
    expect(second).not.toBe(first);
    const plan = (await loadPlan())!;
    expect(plan.split).toMatchObject({ id: second, templateId: "split.upper-lower" });
    expect(plan.workouts).toHaveLength(2);
    expect(await db.splits.get(first)).toMatchObject({ deletedAt: null });
    expect(await db.workouts.where("splitId").equals(first).count()).toBe(3);
    expect((await listEvents("SplitChosen")).map((e) => e.data.splitId)).toEqual([first, second]);
  });

  it("works with no active Split, rejects an empty Workout, and a failed write changes nothing", async () => {
    await ensureUserSettings();
    await expect(changeSplit({ templateId: "x", workouts: [{ templateId: "y", exercises: [] }] })).rejects.toThrow();
    const first = await createSplit(template("split.push-pull-legs"));
    const before = await counts();
    vi.spyOn(db.workouts, "put").mockRejectedValueOnce(new Error("workout put failed"));
    await expect(changeSplit(template("split.upper-lower"))).rejects.toThrow("workout put failed");
    expect(await counts()).toEqual(before);
    expect((await loadPlan())!.split.id).toBe(first);
  });
});
