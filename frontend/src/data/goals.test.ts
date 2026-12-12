import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "./db";
import { loadLatestGoal, saveGoalChange } from "./goals";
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
