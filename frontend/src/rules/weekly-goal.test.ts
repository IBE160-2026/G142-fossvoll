import { describe, expect, it } from "vitest";
import type { SessionEvent } from "./session";
import { countingDates, weeklyProgress } from "./weekly-goal";

const start = (id: string, localStartDate: string): SessionEvent => ({
  id,
  type: "SessionStarted",
  occurredAt: `${localStartDate}T10:00:00.000Z`,
  data: { workoutId: "w", templateId: "t", source: "rotation", localStartDate, timeZone: "Europe/Oslo", exercises: [] },
});
const finish = (id: string, loggedSetCount: number): SessionEvent => ({
  id,
  type: "SessionFinished",
  occurredAt: "2026-12-01T11:00:00.000Z",
  data: { loggedSetCount, finishedAt: "2026-12-01T11:00:00.000Z" },
});

// 2026-12-07 is a Monday (2026-W50).
const goals = [{ weeklyGoal: 3, effectiveFromWeek: "2026-W40" }];

describe("countingDates", () => {
  it("counts only finishes with at least one Set", () => {
    const events = [start("a", "2026-12-07"), finish("a", 4), start("b", "2026-12-08"), finish("b", 0), start("c", "2026-12-09")];
    expect(countingDates(events)).toEqual(["2026-12-07"]);
  });
  it("counts a stale Session with Sets, not one without", () => {
    const stale = [
      { snapshot: { localStartDate: "2026-12-08" }, liveSetCount: 2 },
      { snapshot: { localStartDate: "2026-12-09" }, liveSetCount: 0 },
    ];
    expect(countingDates([], stale)).toEqual(["2026-12-08"]);
  });
});

describe("weeklyProgress", () => {
  it("keys Sessions by the ISO Week of their local start date (Mon–Sun)", () => {
    const dates = ["2026-12-06", "2026-12-07", "2026-12-13", "2026-12-14"];
    expect(weeklyProgress(dates, goals, "2026-W50")).toEqual({ goal: 3, count: 2, met: false });
  });
  it("is met at the goal and counts extras", () => {
    const dates = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];
    expect(weeklyProgress(dates.slice(0, 3), goals, "2026-W50")).toMatchObject({ count: 3, met: true });
    expect(weeklyProgress(dates, goals, "2026-W50")).toEqual({ goal: 3, count: 4, met: true });
  });
  it("uses the latest goal effective on or before the Week", () => {
    const changed = [...goals, { weeklyGoal: 4, effectiveFromWeek: "2026-W50" }];
    expect(weeklyProgress([], changed, "2026-W49")?.goal).toBe(3);
    expect(weeklyProgress([], changed, "2026-W50")?.goal).toBe(4);
  });
  it("is undefined before any goal applies", () => {
    expect(weeklyProgress([], goals, "2026-W39")).toBeUndefined();
  });
});
