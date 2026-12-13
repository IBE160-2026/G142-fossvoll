import { describe, expect, it } from "vitest";
import { defaultExercise, sessionsSeries, sessionsSummary, weekNumber, weightSeries, weightSummary, type ChartSet } from "./progress";

const TZ = "Europe/Oslo";
// 2026-12-13 is a Sunday (W50); W49 starts 2026-11-30, W48 2026-11-23, W47 2026-11-16.
const TODAY = "2026-12-13";
const set = (date: string, kg: number, ex = "e1", deletedAt: string | null = null): ChartSet => ({
  exerciseId: ex,
  weightKg: kg,
  loggedAt: `${date}T10:00:00.000Z`,
  deletedAt,
});

describe("weightSeries", () => {
  it("steps the heaviest Set per Week and reports the change", () => {
    const s = weightSeries([set("2026-11-17", 60), set("2026-11-18", 62.5), set("2026-11-24", 65), set("2026-12-08", 70)], "e1", TZ, TODAY);
    expect(s.map((p) => p.week)).toEqual(["2026-W47", "2026-W48", "2026-W49", "2026-W50"]);
    expect(s.map((p) => p.kg)).toEqual([62.5, 65, undefined, 70]);
    expect(s.map((p) => p.value)).toEqual([62.5, 65, 65, 70]);
    expect(s.map((p) => p.change)).toEqual([undefined, 2.5, undefined, 5]);
  });
  it("carries a gap Week flat with no marker", () => {
    const s = weightSeries([set("2026-11-17", 60), set("2026-12-08", 60)], "e1", TZ, TODAY);
    expect(s[1]).toMatchObject({ kg: undefined, value: 60, change: undefined });
  });
  it("is empty for an Exercise never logged, ignoring other Exercises", () => {
    expect(weightSeries([set("2026-12-08", 60, "e2")], "e1", TZ, TODAY)).toEqual([]);
  });
  it("drops a deleted Set to the next heaviest", () => {
    const s = weightSeries([set("2026-12-08", 70, "e1", "2026-12-09T00:00:00Z"), set("2026-12-09", 60)], "e1", TZ, TODAY);
    expect(s.at(-1)!.kg).toBe(60);
  });
  it("shows at most the last 8 Weeks", () => {
    const s = weightSeries([set("2026-06-02", 40), set("2026-12-08", 60)], "e1", TZ, TODAY);
    expect(s).toHaveLength(8);
    expect(s[0]!.kg).toBeUndefined();
    expect(s[0]!.value).toBe(40);
  });
  it("uses the local date in the time zone for the Week", () => {
    // 2026-12-06T23:30Z is Monday 2026-12-07 in Oslo: W50.
    const s = weightSeries([{ ...set("2026-12-06", 50), loggedAt: "2026-12-06T23:30:00.000Z" }], "e1", TZ, TODAY);
    expect(s).toEqual([{ week: "2026-W50", kg: 50, value: 50, change: undefined }]);
  });
});

describe("weightSummary", () => {
  it("is a single value for one marker", () => {
    expect(weightSummary(weightSeries([set("2026-12-08", 60)], "e1", TZ, TODAY))).toMatchObject({ kind: "single", kg: 60 });
  });
  it("is last minus first over the Weeks from the first marker", () => {
    const s = weightSeries([set("2026-11-03", 60), set("2026-12-08", 70)], "e1", TZ, TODAY);
    expect(weightSummary(s)).toEqual({ kind: "delta", kg: 70, deltaKg: 10, weeks: 6 });
  });
  it("reports a drop as a negative delta", () => {
    const s = weightSeries([set("2026-11-17", 70), set("2026-12-08", 65)], "e1", TZ, TODAY);
    expect(weightSummary(s)?.deltaKg).toBe(-5);
  });
  it("is undefined without a marker", () => {
    expect(weightSummary([])).toBeUndefined();
  });
});

describe("defaultExercise", () => {
  it("is the newest live Set's Exercise, else the fallback", () => {
    const a = { ...set("2026-12-01", 50, "e1"), id: "a" };
    const b = { ...set("2026-12-02", 50, "e2"), id: "b" };
    expect(defaultExercise([a, b], "x")).toBe("e2");
    expect(defaultExercise([a, { ...b, deletedAt: "2026-12-03T00:00:00Z" }], "x")).toBe("e1");
    expect(defaultExercise([], "x")).toBe("x");
  });
});

describe("sessionsSeries", () => {
  const goals = [
    { weeklyGoal: 3, effectiveFromWeek: "2026-W40" },
    { weeklyGoal: 4, effectiveFromWeek: "2026-W49" },
  ];
  const dates = ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-30", "2026-12-01"];
  it("counts per Week with each Week's own goal and marks the current Week", () => {
    const s = sessionsSeries(dates, goals, TODAY, "2026-W47");
    expect(s.map((p) => [p.week, p.count, p.goal, p.met, p.current])).toEqual([
      ["2026-W47", 0, 3, false, false],
      ["2026-W48", 3, 3, true, false],
      ["2026-W49", 2, 4, false, false],
      ["2026-W50", 0, 4, false, true],
    ]);
  });
  it("starts at the sign-up Week and never goes back more than 8 Weeks", () => {
    expect(sessionsSeries([], goals, TODAY, "2026-W20")).toHaveLength(8);
    expect(sessionsSeries([], goals, TODAY, "2026-W49")).toHaveLength(2);
  });
  it("leaves the goal out before any applied", () => {
    expect(sessionsSeries([], [{ weeklyGoal: 3, effectiveFromWeek: "2026-W49" }], TODAY, "2026-W48")[0]).toMatchObject({ goal: undefined, met: false });
  });
  it("summarises Sessions, Weeks and a Streak of at least 2", () => {
    const met = ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03"];
    const s = sessionsSeries(met, goals, TODAY, "2026-W48");
    expect(sessionsSummary(s, met, goals, TODAY)).toEqual({ sessions: 7, weeks: 3, streak: 2 });
    expect(sessionsSummary(s, ["2026-11-23"], goals, TODAY).streak).toBe(0);
  });
});

describe("weekNumber", () => {
  it("is the number of the ISO Week", () => {
    expect(weekNumber("2026-W07")).toBe(7);
  });
});
