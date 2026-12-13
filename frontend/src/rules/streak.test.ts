import { describe, expect, it } from "vitest";
import { addDays, calendarWindow, milestoneOf, mondayOf, reachedMilestone, streaks } from "./streak";
import { signUpWeek } from "./signup-week";

// 2026-12-14 is a Monday (2026-W51); 2026-12-07 W50, 11-30 W49, 11-23 W48, 11-16 W47.
const goals = [{ weeklyGoal: 2, effectiveFromWeek: "2026-W40" }];
const week = (monday: string, n: number) => Array.from({ length: n }, (_, i) => addDays(monday, i));

describe("dates", () => {
  it("finds the Monday and moves days", () => {
    expect(mondayOf("2026-12-13")).toBe("2026-12-07");
    expect(mondayOf("2026-12-14")).toBe("2026-12-14");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("streaks", () => {
  it("counts Weeks in a row; the unmet current Week does not break it", () => {
    const dates = [...week("2026-11-30", 2), ...week("2026-12-07", 2)];
    expect(streaks(dates, goals, "2026-12-15")).toEqual({ current: 2, best: 2 });
  });
  it("counts the current Week once it is met", () => {
    const dates = [...week("2026-12-07", 2), ...week("2026-12-14", 2)];
    expect(streaks(dates, goals, "2026-12-15")).toEqual({ current: 2, best: 2 });
  });
  it("a past Week that is not met (a rest Week) ends the Streak; best is kept", () => {
    const dates = [...week("2026-11-23", 2), ...week("2026-11-30", 2), ...week("2026-12-14", 2)];
    expect(streaks(dates, goals, "2026-12-15")).toEqual({ current: 1, best: 2 });
    expect(streaks(dates.slice(0, 4), goals, "2026-12-15")).toEqual({ current: 0, best: 2 });
  });
  it("extras count and a goal change applies only from its Week", () => {
    const changed = [...goals, { weeklyGoal: 3, effectiveFromWeek: "2026-W51" }];
    const dates = [...week("2026-12-07", 4), ...week("2026-12-14", 2)];
    expect(streaks(dates, changed, "2026-12-16")).toEqual({ current: 1, best: 1 });
  });
  it("is zero with no counting Session", () => {
    expect(streaks([], goals, "2026-12-15")).toEqual({ current: 0, best: 0 });
  });
});

describe("milestones", () => {
  it("sit at 4, 8, 12, 16 …", () => {
    expect([0, 3, 4, 5, 8, 12, 16].map(milestoneOf)).toEqual([undefined, undefined, 4, undefined, 8, 12, 16]);
  });
  it("are reached only when the Streak grows onto one", () => {
    expect(reachedMilestone({ current: 3, best: 3 }, { current: 4, best: 4 })).toBe(4);
    expect(reachedMilestone({ current: 4, best: 4 }, { current: 4, best: 4 })).toBeUndefined();
    expect(reachedMilestone({ current: 4, best: 4 }, { current: 5, best: 5 })).toBeUndefined();
  });
});

describe("calendarWindow", () => {
  const dates = [...week("2026-11-30", 2), "2026-12-14"];
  it("lists the last 4 Weeks oldest first with day states, rest Weeks and met Weeks", () => {
    const rows = calendarWindow(dates, goals, "2026-12-15", undefined);
    expect(rows.map((r) => r.week)).toEqual(["2026-W48", "2026-W49", "2026-W50", "2026-W51"]);
    expect(rows.map((r) => r.rest)).toEqual([true, false, true, false]);
    expect(rows[1]).toMatchObject({ count: 2, goal: 2, met: true, number: 49 });
    const current = rows[3];
    expect(current.days.map((d) => d.state)).toEqual(["trained", "today", "future", "future", "future", "future", "future"]);
    expect(current).toMatchObject({ count: 1, met: false, rest: false });
  });
  it("never reaches before the sign-up Week", () => {
    expect(calendarWindow(dates, goals, "2026-12-15", "2026-W51").map((r) => r.week)).toEqual(["2026-W51"]);
  });
  it("marks today as trained when it counts", () => {
    const today = calendarWindow(["2026-12-15"], goals, "2026-12-15", undefined)[3].days[1];
    expect(today).toMatchObject({ state: "today", trained: true });
  });
});

describe("signUpWeek", () => {
  it("is the first GoalChange's Week", () => {
    expect(signUpWeek("2026-W49", "2026-12-14T10:00:00Z", "Europe/Oslo")).toBe("2026-W49");
  });
  it("falls back to the Week of the first SplitChosen in the local zone", () => {
    expect(signUpWeek(undefined, "2026-12-13T23:30:00Z", "Europe/Oslo")).toBe("2026-W51");
    expect(signUpWeek(undefined, "2026-12-13T23:30:00Z", "UTC")).toBe("2026-W50");
  });
  it("is undefined with neither", () => {
    expect(signUpWeek(undefined, undefined, "UTC")).toBeUndefined();
  });
});
