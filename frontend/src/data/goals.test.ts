import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "./db";
import { loadLatestGoal, saveEquipmentChange, saveGoalChange, saveGoalsChange, saveWeeklyGoalChange } from "./goals";
import { appendEvent } from "./events";
import { listOutbox } from "./outbox";
import { withEmptyDb } from "./test-db";

withEmptyDb();

const answers = { experience: "helt-ny", objective: "bygge-muskler", focus: ["bein", "rygg"], weeklyGoal: 3 } as const;

describe("saveGoalChange", () => {
  it("has no goal on a fresh install", async () => {
    expect(await loadLatestGoal()).toBeNull();
  });

  it("writes one GoalChange with the ISO Week of today and an outbox entry", async () => {
    const goal = await saveGoalChange({ ...answers, focus: [...answers.focus] }, new Date("2026-12-12T10:00:00Z"), "Europe/Oslo");
    expect(goal).toEqual({ ...answers, focus: ["bein", "rygg"], effectiveFromWeek: "2026-W50" });
    expect(await db.events.where("type").equals("GoalChange").count()).toBe(1);
    const outbox = await listOutbox();
    expect(outbox).toHaveLength(1);
    expect(outbox[0]).toMatchObject({ type: "GoalChange", deletedAt: null, data: { weeklyGoal: 3, effectiveFromWeek: "2026-W50" } });
  });

  it("uses the device time zone for the Week edge, and the ISO year at the turn", async () => {
    const at = (iso: string) => saveGoalChange({ ...answers, focus: ["bein"] }, new Date(iso), "Europe/Oslo");
    expect((await at("2026-12-13T22:30:00Z")).effectiveFromWeek).toBe("2026-W50");
    expect((await at("2026-12-13T23:30:00Z")).effectiveFromWeek).toBe("2026-W51");
    expect((await at("2027-01-01T12:00:00Z")).effectiveFromWeek).toBe("2026-W53");
  });

  it("appends a new GoalChange on every save, keeping the history, and the latest wins", async () => {
    await saveGoalChange({ ...answers, focus: ["bein"] }, new Date("2026-12-12T10:00:00Z"), "Europe/Oslo");
    await saveGoalChange({ ...answers, focus: ["bein"], weeklyGoal: 4 }, new Date("2026-12-12T11:00:00Z"), "Europe/Oslo");
    expect(await db.events.where("type").equals("GoalChange").count()).toBe(2);
    expect((await loadLatestGoal())?.weeklyGoal).toBe(4);
  });

  it("carries equipment over from the previous GoalChange", async () => {
    await db.events.add({
      id: "g1",
      type: "GoalChange",
      occurredAt: "2026-12-12T09:00:00.000Z",
      deviceId: "d",
      schemaVersion: 1,
      data: { ...answers, focus: ["bein"], equipment: ["equipment.squat-rack"], effectiveFromWeek: "2026-W50" },
    });
    const goal = await saveGoalChange({ ...answers, focus: ["bein"] }, new Date("2026-12-12T10:00:00Z"), "Europe/Oslo");
    expect(goal.equipment).toEqual(["equipment.squat-rack"]);
  });

  it("rejects incomplete answers and writes nothing", async () => {
    await expect(saveGoalChange({ experience: "litt", focus: [] })).rejects.toThrow();
    expect(await db.events.count()).toBe(0);
    expect(await listOutbox()).toHaveLength(0);
  });
});

describe("saveEquipmentChange", () => {
  const BENCH = "equipment.barbell-bench";
  const RACK = "equipment.squat-rack";
  const at = new Date("2026-12-12T10:00:00Z");
  const seed = () => saveGoalChange({ ...answers, focus: [...answers.focus] }, new Date("2026-12-01T10:00:00Z"), "Europe/Oslo");

  it("appends a GoalChange with the goal answers, the ticks in content order and an outbox entry", async () => {
    await seed();
    expect(await saveEquipmentChange([RACK, BENCH, "equipment.unknown"], at, "Europe/Oslo")).toBe(true);
    const latest = await loadLatestGoal();
    expect(latest).toEqual({ ...answers, focus: ["bein", "rygg"], equipment: [BENCH, RACK], effectiveFromWeek: "2026-W50" });
    expect(await db.events.where("type").equals("GoalChange").count()).toBe(2);
    expect(await listOutbox()).toHaveLength(2);
  });

  it("writes nothing for no ticks when no equipment is stored", async () => {
    await seed();
    expect(await saveEquipmentChange([], at, "Europe/Oslo")).toBe(false);
    expect(await db.events.count()).toBe(1);
  });

  it("writes nothing when the same set is ticked again", async () => {
    await seed();
    await saveEquipmentChange([BENCH], at, "Europe/Oslo");
    expect(await saveEquipmentChange([BENCH], at, "Europe/Oslo")).toBe(false);
    expect(await db.events.count()).toBe(2);
  });

  it("appends a GoalChange without equipment when the ticks are cleared", async () => {
    await seed();
    await saveEquipmentChange([BENCH], at, "Europe/Oslo");
    expect(await saveEquipmentChange([], at, "Europe/Oslo")).toBe(true);
    const latest = await loadLatestGoal();
    expect(latest).not.toHaveProperty("equipment");
    expect(latest?.weeklyGoal).toBe(3);
    expect(await db.events.count()).toBe(3);
  });

  it("throws with ticks and no goal yet, and writes nothing", async () => {
    await expect(saveEquipmentChange([BENCH], at, "Europe/Oslo")).rejects.toThrow();
    expect(await db.events.count()).toBe(0);
  });

  it("writes nothing with no ticks and no goal yet", async () => {
    expect(await saveEquipmentChange([], at, "Europe/Oslo")).toBe(false);
    expect(await db.events.count()).toBe(0);
  });

  it("clears a stored list of only unknown ids with a GoalChange without equipment", async () => {
    await appendEvent("GoalChange", { ...answers, focus: [...answers.focus], equipment: ["equipment.gone"], effectiveFromWeek: "2026-W49" }, "2026-12-01T10:00:00Z");
    expect(await saveEquipmentChange([], at, "Europe/Oslo")).toBe(true);
    expect(await loadLatestGoal()).not.toHaveProperty("equipment");
    expect(await db.events.count()).toBe(2);
  });
});

describe("saveWeeklyGoalChange", () => {
  const at = new Date("2026-12-12T10:00:00Z");

  it("copies the latest goal incl. equipment with the lower Weekly Goal, plus an outbox entry", async () => {
    await saveGoalChange({ ...answers, focus: ["bein"], weeklyGoal: 5 }, at, "Europe/Oslo");
    await saveEquipmentChange(["equipment.squat-rack"], at, "Europe/Oslo");
    const before = await db.events.count();
    expect(await saveWeeklyGoalChange(4, new Date("2026-12-14T10:00:00Z"), "Europe/Oslo")).toBe(true);
    expect(await db.events.count()).toBe(before + 1);
    expect(await loadLatestGoal()).toEqual({
      experience: "helt-ny",
      objective: "bygge-muskler",
      focus: ["bein"],
      weeklyGoal: 4,
      equipment: ["equipment.squat-rack"],
      effectiveFromWeek: "2026-W51",
    });
    expect((await listOutbox()).filter((o) => o.type === "GoalChange")).toHaveLength(before + 1);
  });

  it("writes nothing when the Weekly Goal is the same", async () => {
    await saveGoalChange({ ...answers, focus: ["bein"] }, at, "Europe/Oslo");
    expect(await saveWeeklyGoalChange(3, at, "Europe/Oslo")).toBe(false);
    expect(await db.events.count()).toBe(1);
  });

  it("throws with no goal or an invalid number, writing nothing", async () => {
    await expect(saveWeeklyGoalChange(4, at, "Europe/Oslo")).rejects.toThrow();
    await saveGoalChange({ ...answers, focus: ["bein"] }, at, "Europe/Oslo");
    await expect(saveWeeklyGoalChange(0, at, "Europe/Oslo")).rejects.toThrow();
    expect(await db.events.count()).toBe(1);
  });
});

describe("saveGoalsChange (Endre mål)", () => {
  const at = new Date("2026-12-12T10:00:00Z");
  const later = new Date("2026-12-15T10:00:00Z");
  const mine = { ...answers, focus: ["bein", "rygg"] as ("bein" | "rygg")[] };

  it("writes the first goal when there is none", async () => {
    expect(await saveGoalsChange(mine, at, "Europe/Oslo")).toBe(true);
    expect(await db.events.count()).toBe(1);
  });

  it("writes nothing for unchanged answers", async () => {
    await saveGoalChange(mine, at, "Europe/Oslo");
    expect(await saveGoalsChange({ ...mine, focus: ["rygg", "bein"] }, later, "Europe/Oslo")).toBe(false);
    expect(await db.events.count()).toBe(1);
  });

  it("appends a GoalChange effective this Week, keeps Equipment, and leaves the old one as it was", async () => {
    await saveGoalChange(mine, at, "Europe/Oslo");
    await saveEquipmentChange(["equipment.dumbbell-rack"], at, "Europe/Oslo");
    expect(await saveGoalsChange({ ...mine, weeklyGoal: 4 }, later, "Europe/Oslo")).toBe(true);
    const events = await db.events.where("type").equals("GoalChange").sortBy("occurredAt");
    expect(events.map((e) => (e.data as { weeklyGoal: number }).weeklyGoal)).toEqual([3, 3, 4]);
    expect(await loadLatestGoal()).toMatchObject({ weeklyGoal: 4, effectiveFromWeek: "2026-W51", equipment: ["equipment.dumbbell-rack"] });
  });

  it("throws on incomplete answers, writing nothing", async () => {
    await expect(saveGoalsChange({ focus: [] }, at, "Europe/Oslo")).rejects.toThrow();
    expect(await db.events.count()).toBe(0);
  });
});
