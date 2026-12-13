import { describe, expect, it } from "vitest";
import { answersDiffer, answersOf, EMPTY_ANSWERS, firstMissing, normalizeAnswers, normalizeEquipment, toggleFocus, weeklyGoalForWeek, type GoalAnswers, type GoalData } from "./goals";

const full: GoalAnswers = { experience: "helt-ny", objective: "bygge-muskler", focus: ["bein", "rygg"], weeklyGoal: 3 };

describe("firstMissing", () => {
  it("is undefined when all four are answered", () => {
    expect(firstMissing(full)).toBeUndefined();
  });

  it("asks in the order Erfaring, Mål, Fokus, Økter", () => {
    expect(firstMissing(EMPTY_ANSWERS)).toBe("experience");
    expect(firstMissing({ ...EMPTY_ANSWERS, experience: "litt" })).toBe("objective");
    expect(firstMissing({ ...EMPTY_ANSWERS, experience: "litt", objective: "bli-sterkere" })).toBe("focus");
    expect(firstMissing({ ...full, weeklyGoal: undefined })).toBe("weeklyGoal");
    expect(firstMissing({ ...full, focus: [] })).toBe("focus");
  });

  it("takes only whole numbers 1–7 as a Weekly Goal", () => {
    for (const weeklyGoal of [0, 8, 2.5, Number.NaN]) expect(firstMissing({ ...full, weeklyGoal })).toBe("weeklyGoal");
    for (const weeklyGoal of [1, 7]) expect(firstMissing({ ...full, weeklyGoal })).toBeUndefined();
  });
});

describe("toggleFocus", () => {
  it("toggles independently and keeps the canonical order", () => {
    expect(toggleFocus([], "armer")).toEqual(["armer"]);
    expect(toggleFocus(["armer"], "bein")).toEqual(["bein", "armer"]);
    expect(toggleFocus(["bein", "armer"], "bein")).toEqual(["armer"]);
    expect(toggleFocus(["bein"], "bein")).toEqual([]);
  });
});

describe("normalizeAnswers", () => {
  it("drops unknown ids and bad numbers", () => {
    expect(normalizeAnswers({ experience: "ekspert", objective: "bli-sterkere", focus: ["rygg", "nakke"], weeklyGoal: 9 })).toEqual({
      objective: "bli-sterkere",
      focus: ["rygg"],
    });
    expect(normalizeAnswers(null)).toEqual(EMPTY_ANSWERS);
  });

  it("reads the answers of a GoalChange", () => {
    expect(answersOf({ ...full, effectiveFromWeek: "2026-W50", equipment: ["equipment.squat-rack"] } as never)).toEqual(full);
  });
});

describe("normalizeEquipment", () => {
  const known = ["a", "b", "c"];
  it("drops unknown ids and duplicates and keeps the content order", () => {
    expect(normalizeEquipment(["c", "x", "a", "a"], known)).toEqual(["a", "c"]);
  });
  it("is empty for anything that is not a list", () => {
    expect(normalizeEquipment(undefined, known)).toEqual([]);
    expect(normalizeEquipment("a", known)).toEqual([]);
  });
});

describe("weeklyGoalForWeek (AR-15)", () => {
  const changes = [
    { weeklyGoal: 3, effectiveFromWeek: "2026-W48" },
    { weeklyGoal: 4, effectiveFromWeek: "2026-W50" },
    { weeklyGoal: 2, effectiveFromWeek: "2026-W50" },
  ];

  it("past Weeks keep the goal that applied then", () => {
    expect(weeklyGoalForWeek(changes, "2026-W48")).toBe(3);
    expect(weeklyGoalForWeek(changes, "2026-W49")).toBe(3);
  });

  it("a change applies from its own Week on, the later one in the same Week winning", () => {
    expect(weeklyGoalForWeek(changes, "2026-W50")).toBe(2);
    expect(weeklyGoalForWeek(changes, "2027-W01")).toBe(2);
  });

  it("is undefined before the first change, and across the ISO year turn", () => {
    expect(weeklyGoalForWeek(changes, "2026-W47")).toBeUndefined();
    expect(weeklyGoalForWeek([], "2026-W50")).toBeUndefined();
    expect(weeklyGoalForWeek([{ weeklyGoal: 5, effectiveFromWeek: "2026-W53" }], "2026-W52")).toBeUndefined();
  });
});

describe("answersDiffer", () => {
  const goal: GoalData = { ...full, focus: ["bein", "rygg"], effectiveFromWeek: "2026-W50" } as GoalData;
  it("is false for the same answers, whatever the focus order", () => {
    expect(answersDiffer(full, goal)).toBe(false);
    expect(answersDiffer({ ...full, focus: ["rygg", "bein"] }, goal)).toBe(false);
  });
  it("is true when any group changed", () => {
    expect(answersDiffer({ ...full, weeklyGoal: 4 }, goal)).toBe(true);
    expect(answersDiffer({ ...full, experience: "mye" }, goal)).toBe(true);
    expect(answersDiffer({ ...full, objective: "bli-sterkere" }, goal)).toBe(true);
    expect(answersDiffer({ ...full, focus: ["bein"] }, goal)).toBe(true);
  });
});
