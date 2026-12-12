import { describe, expect, it } from "vitest";
import { firstUnanswered, firstYes, normalizeReality, realityCheck } from "./reality-check";

const none = { jobb: false, "travle-helger": false, barn: false, skole: false };

describe("realityCheck", () => {
  it("busy weekends + kids: max 4; goal 5 suggests 4, goal 3 is no conflict", () => {
    const answers = { ...none, "travle-helger": true, barn: true };
    expect(realityCheck(answers, 5)).toEqual({ points: 2, max: 4, conflict: true, suggestion: 4 });
    expect(realityCheck(answers, 3)).toEqual({ points: 2, max: 4, conflict: false });
    expect(realityCheck(answers, 4).conflict).toBe(false);
  });

  it("all four yes: max 2 (never below)", () => {
    const answers = { jobb: true, "travle-helger": true, barn: true, skole: true };
    expect(realityCheck(answers, 3)).toMatchObject({ points: 4, max: 2, conflict: true, suggestion: 2 });
    expect(realityCheck(answers, 2).conflict).toBe(false);
  });

  it("all no: max 6, no conflict up to 6", () => {
    expect(realityCheck(none, 6)).toEqual({ points: 0, max: 6, conflict: false });
    expect(realityCheck(none, 7).suggestion).toBe(6);
  });

  it("no goal is no conflict", () => {
    expect(realityCheck({ jobb: true }, null).conflict).toBe(false);
    expect(realityCheck({ jobb: true }, undefined).conflict).toBe(false);
  });

  it("never suggests a number at or above the goal", () => {
    for (let goal = 1; goal <= 7; goal++) {
      const r = realityCheck({ jobb: true, barn: true }, goal);
      if (r.suggestion !== undefined) expect(r.suggestion).toBeLessThan(goal);
    }
  });
});

describe("normalizeReality / firstUnanswered / firstYes", () => {
  it("keeps only known ids with booleans", () => {
    expect(normalizeReality({ jobb: true, barn: "ja", nope: true, skole: false })).toEqual({ jobb: true, skole: false });
    expect(normalizeReality(null)).toEqual({});
    expect(normalizeReality("x")).toEqual({});
  });

  it("finds the first unanswered question in order", () => {
    expect(firstUnanswered({})).toBe("jobb");
    expect(firstUnanswered({ jobb: false, barn: true })).toBe("travle-helger");
    expect(firstUnanswered(none)).toBeUndefined();
  });

  it("finds the first yes in question order", () => {
    expect(firstYes({ skole: true, barn: true })).toBe("barn");
    expect(firstYes(none)).toBeUndefined();
  });
});
