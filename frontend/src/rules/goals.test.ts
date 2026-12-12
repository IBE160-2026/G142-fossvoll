import { describe, expect, it } from "vitest";
import { answersOf, EMPTY_ANSWERS, firstMissing, normalizeAnswers, normalizeEquipment, toggleFocus, type GoalAnswers } from "./goals";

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
