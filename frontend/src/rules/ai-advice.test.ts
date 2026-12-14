import { describe, expect, it } from "vitest";
import { content } from "@/content";
import { allowedRealityLineIds, checkedRealityLine, mergeOptionAdvice, type OptionAdvice } from "./ai-advice";
import { FEWER_SETS, FOCUS_FIRST, SHORTER_WORKOUTS } from "./adaptations";
import { splitOptions } from "./split-options";

const base = splitOptions({ focus: ["bein"], weeklyGoal: 3 }, content);
const advice = (templateId: string, adaptations: string[] = [], whyId: string | null = null): OptionAdvice => ({ templateId, adaptations, whyId });
const [a, b, c] = base.map((o) => o.templateId);

describe("mergeOptionAdvice", () => {
  it("reorders, drops down to two, applies the adaptations and carries the why line", () => {
    const merged = mergeOptionAdvice(base, [advice(b, [FEWER_SETS, SHORTER_WORKOUTS], "buddy.plan-why-calm-start"), advice(a)], ["bein"], content)!;
    expect(merged.map((o) => o.templateId)).toEqual([b, a]);
    expect(merged[0].adaptations).toEqual([FEWER_SETS, SHORTER_WORKOUTS]);
    expect(merged[0].whyId).toBe("buddy.plan-why-calm-start");
    expect(merged[1].adaptations).toEqual([]);
    expect(merged[1].whyId).toBeUndefined();
    const original = base.find((o) => o.templateId === b)!;
    expect(merged[0].workouts[0].exercises.length).toBeLessThanOrEqual(original.workouts[0].exercises.length);
    expect(merged[0].workouts[0].exercises.every((e) => e.plannedSets <= 3)).toBe(true);
  });

  it("leaves the rule-based options untouched", () => {
    const before = JSON.stringify(base);
    mergeOptionAdvice(base, [advice(a, [FOCUS_FIRST]), advice(b)], ["bein"], content);
    expect(JSON.stringify(base)).toBe(before);
  });

  it.each([
    ["a template that was not offered", [advice(a), advice("split.invented")]],
    ["a template twice", [advice(a), advice(a)]],
    ["only one option", [advice(a)]],
    ["more options than offered", [advice(a), advice(b), advice(c), advice(a)]],
    ["an unknown adaptation", [advice(a, ["adaptation.invented"]), advice(b)]],
    ["three adaptations", [advice(a, [FEWER_SETS, SHORTER_WORKOUTS, FOCUS_FIRST]), advice(b)]],
    ["an adaptation twice", [advice(a, [FEWER_SETS, FEWER_SETS]), advice(b)]],
    ["an unknown why line", [advice(a, [], "buddy.plan-why-invented"), advice(b)]],
    ["a line of another category as the why line", [advice(a, [], "buddy.reality-ok"), advice(b)]],
  ])("changes nothing for %s", (_name, items) => {
    expect(mergeOptionAdvice(base, items, ["bein"], content)).toBeUndefined();
  });

  it("changes nothing when there is no advice, or nothing to advise on", () => {
    expect(mergeOptionAdvice(base, null, [], content)).toBeUndefined();
    expect(mergeOptionAdvice([], [advice(a)], [], content)).toBeUndefined();
  });
});

describe("the Reality Check lines the AI may pick", () => {
  const lines = content.buddyLines;
  const no = { jobb: false, "travle-helger": false, barn: false, skole: false };
  const ids = (answers: object, goal: number | null) => [...allowedRealityLineIds(answers, goal, lines)].sort();

  it("no conflict: the general line, the topic lines of every ja, and ledig only when all are nei", () => {
    expect(ids(no, 3)).toEqual(["buddy.reality-ok", "buddy.reality-ok-ledig"]);
    expect(ids({ ...no, barn: true, skole: true }, 3)).toEqual(["buddy.reality-ok", "buddy.reality-ok-barn", "buddy.reality-ok-skole"]);
    expect(ids({ jobb: true }, 3)).toEqual(["buddy.reality-ok", "buddy.reality-ok-jobb"]);
  });

  it("a conflict: the conflict lines, never the ok lines, never ledig", () => {
    const answers = { ...no, jobb: true, "travle-helger": true };
    expect(ids(answers, 6)).toEqual(["buddy.reality-conflict", "buddy.reality-conflict-helger", "buddy.reality-conflict-jobb"]);
    // A Weekly Goal of 7 conflicts even with four "nei" (the most that fits is 6), so no ledig line.
    expect(ids(no, 7)).toEqual(["buddy.reality-conflict"]);
  });

  it("no Weekly Goal is never a conflict", () => {
    expect(ids({ ...no, jobb: true }, null)).toEqual(["buddy.reality-ok", "buddy.reality-ok-jobb"]);
  });

  it("checkedRealityLine returns the line only when it is allowed", () => {
    expect(checkedRealityLine("buddy.reality-ok-ledig", no, 3, lines)?.id).toBe("buddy.reality-ok-ledig");
    expect(checkedRealityLine("buddy.reality-ok-jobb", no, 3, lines)).toBeUndefined();
    expect(checkedRealityLine("buddy.reality-conflict", no, 3, lines)).toBeUndefined();
    expect(checkedRealityLine("buddy.invented", no, 3, lines)).toBeUndefined();
    expect(checkedRealityLine(null, no, 3, lines)).toBeUndefined();
  });
});
