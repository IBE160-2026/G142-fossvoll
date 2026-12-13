import { describe, expect, it } from "vitest";
import { progressionNudge, veryHard, type NudgeSet, type NudgeWeightType } from "./nudge";

const TZ = "Europe/Oslo";
const SQUAT = "exercise.squat-barbell";
const NOW = "session-now";
let seq = 0;

/** A Set logged at noon UTC on `date`, in Session `session`. */
function set(date: string, kg: number, session = `s-${date}`, extra: Partial<NudgeSet> = {}): NudgeSet {
  seq += 1;
  return {
    id: `id-${String(seq).padStart(6, "0")}`,
    sessionId: session,
    exerciseId: SQUAT,
    weightKg: kg,
    loggedAt: `${date}T12:00:${String(seq % 60).padStart(2, "0")}.000Z`,
    ...extra,
  };
}

const nudge = (sets: NudgeSet[], weightType: NudgeWeightType = "barbell") =>
  progressionNudge({ exerciseId: SQUAT, weightType, sets, sessionId: NOW, timeZone: TZ });

// Mondays of three consecutive ISO Weeks.
const W1 = "2026-11-23";
const W2 = "2026-11-30";
const W3 = "2026-12-07";

describe("progressionNudge", () => {
  it("suggests +2.5 kg when the heaviest weight is the same two Weeks in a row (barbell, machine, cable)", () => {
    for (const type of ["barbell", "machine", "cable"] as const) {
      expect(nudge([set(W2, 60), set(W3, 60)], type)).toEqual({ previousKg: 60, suggestedKg: 62.5 });
    }
  });

  it("suggests +1 kg on a dumbbell", () => {
    expect(nudge([set(W2, 12), set(W3, 12)], "dumbbell")).toEqual({ previousKg: 12, suggestedKg: 13 });
  });

  it("never nudges a bodyweight Exercise or 0 kg", () => {
    expect(nudge([set(W2, 60), set(W3, 60)], "bodyweight")).toBeUndefined();
    expect(nudge([set(W2, 0), set(W3, 0)])).toBeUndefined();
  });

  it("the heaviest Set of each Week decides", () => {
    expect(nudge([set(W2, 50), set(W2, 60), set(W3, 55), set(W3, 60)])).toEqual({ previousKg: 60, suggestedKg: 62.5 });
    expect(nudge([set(W2, 60), set(W3, 62.5)])).toBeUndefined();
    expect(nudge([set(W2, 62.5), set(W3, 60)])).toBeUndefined();
  });

  it("needs two consecutive Weeks: a gap Week or a single Week does not trigger", () => {
    expect(nudge([set(W1, 60), set(W3, 60)])).toBeUndefined();
    expect(nudge([set(W3, 60), set("2026-12-09", 60, "s-other")])).toBeUndefined();
  });

  it("an earlier Session this Week counts as the latest Week", () => {
    expect(nudge([set(W2, 60), set("2026-12-08", 60)])).toEqual({ previousKg: 60, suggestedKg: 62.5 });
  });

  it("leaves out the current Session's Sets and deleted Sets", () => {
    expect(nudge([set(W2, 60), set(W3, 60), set(W3, 62.5, NOW)])).toEqual({ previousKg: 60, suggestedKg: 62.5 });
    expect(nudge([set(W2, 60), set(W3, 60), set(W3, 70, "s-del", { deletedAt: "x" })])).toEqual({ previousKg: 60, suggestedKg: 62.5 });
    expect(nudge([set(W2, 60, NOW), set(W3, 60, NOW)])).toBeUndefined();
  });

  it("is suppressed when the last Session's heaviest Set was rated very hard", () => {
    for (const effort of [
      { scale: "rpe", value: 9.5 },
      { scale: "rpe", value: 10 },
      { scale: "one-to-ten", value: 9 },
      { scale: "light-medium-heavy", value: "heavy" },
    ]) {
      expect(nudge([set(W2, 60), set(W3, 60, "last", { effort })]), JSON.stringify(effort)).toBeUndefined();
    }
  });

  it("is not suppressed by hard-but-not-very ratings or unrated Sets", () => {
    for (const effort of [
      { scale: "rpe", value: 9 },
      { scale: "one-to-ten", value: 8 },
      { scale: "light-medium-heavy", value: "medium" },
      undefined,
    ]) {
      expect(nudge([set(W2, 60), set(W3, 60, "last", { effort })]), JSON.stringify(effort)).toEqual({ previousKg: 60, suggestedKg: 62.5 });
    }
  });

  it("a very hard lighter Set or an older Session never suppresses it", () => {
    expect(
      nudge([set(W2, 60, "old", { effort: { scale: "rpe", value: 10 } }), set(W3, 50, "last", { effort: { scale: "rpe", value: 10 } }), set(W3, 60, "last")]),
    ).toEqual({ previousKg: 60, suggestedKg: 62.5 });
  });

  it("on a tie for heaviest, the last logged of them decides", () => {
    expect(nudge([set(W2, 60), set(W3, 60, "last", { effort: { scale: "rpe", value: 10 } }), set(W3, 60, "last")])).toBeDefined();
    expect(nudge([set(W2, 60), set(W3, 60, "last"), set(W3, 60, "last", { effort: { scale: "rpe", value: 10 } })])).toBeUndefined();
  });

  it("uses the local date for the Week (Sunday 23:30 UTC is Monday in Oslo)", () => {
    // 2026-12-06 is a Sunday; 23:30Z is 00:30 Monday 2026-12-07 in Oslo (W3).
    const late = { ...set(W1, 60), loggedAt: "2026-12-06T23:30:00.000Z" };
    expect(nudge([set(W2, 60), late])).toEqual({ previousKg: 60, suggestedKg: 62.5 });
  });

  it("never suggests above 500 kg", () => {
    expect(nudge([set(W2, 499), set(W3, 499)])).toBeUndefined();
  });
});

describe("veryHard", () => {
  it("follows the thresholds per scale; unrated or malformed is never very hard", () => {
    expect(veryHard({ scale: "rpe", value: 9.5 })).toBe(true);
    expect(veryHard({ scale: "rpe", value: 9 })).toBe(false);
    expect(veryHard({ scale: "one-to-ten", value: 9 })).toBe(true);
    expect(veryHard({ scale: "one-to-ten", value: 8 })).toBe(false);
    expect(veryHard({ scale: "light-medium-heavy", value: "heavy" })).toBe(true);
    expect(veryHard({ scale: "light-medium-heavy", value: "medium" })).toBe(false);
    expect(veryHard(undefined)).toBe(false);
    expect(veryHard({ scale: "rpe", value: 12 })).toBe(false);
  });
});
