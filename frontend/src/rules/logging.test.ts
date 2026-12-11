import { describe, expect, it } from "vitest";
import { kgStepOf } from "@/content";
import {
  formatDecimal,
  formatRest,
  latestSet,
  parseDecimal,
  prefill,
  resumeStationIndex,
  setNumber,
  setPips,
  stepValue,
  validateSet,
  type LoggedSet,
} from "./logging";
import { stations } from "./stations";
import { XP_PER_SET } from "./xp";

const BENCH = "exercise.bench-press-barbell";
const SQUAT = "exercise.squat-barbell";
const SHOULDER = "exercise.shoulder-press-barbell";
const CURL = "exercise.biceps-curl-dumbbell";

let next = 0;
/** A Set with an id that sorts after every earlier one (as UUIDv7 ids do). */
const set = (exerciseId: string, weightKg: number, reps: number, deletedAt: string | null = null): LoggedSet => ({
  id: `0193a000-0000-7000-8000-${String(++next).padStart(12, "0")}`,
  exerciseId,
  weightKg,
  reps,
  deletedAt,
});

describe("prefill", () => {
  it("first time ever: 10 reps and 0 kg, not from history", () => {
    expect(prefill(undefined)).toEqual({ values: { weightKg: 0, reps: 10 }, fromHistory: false });
    expect(prefill(null)).toEqual({ values: { weightKg: 0, reps: 10 }, fromHistory: false });
  });

  it("the newest Set of the Exercise, in this Session or the last one", () => {
    const history = [
      set(BENCH, 55, 10),
      set(SQUAT, 80, 5),
      set(BENCH, 60, 8),
      set(BENCH, 62.5, 6, "2026-12-10T18:00:00Z"),
    ];
    // The deleted 62,5 × 6 does not count.
    expect(prefill(latestSet(history, BENCH))).toEqual({ values: { weightKg: 60, reps: 8 }, fromHistory: true });
    expect(prefill(latestSet(history, CURL)).fromHistory).toBe(false);
    expect(latestSet(history)?.exerciseId).toBe(BENCH);
    expect(latestSet(history)?.weightKg).toBe(60);
  });
});

describe("parseDecimal and formatDecimal", () => {
  it.each([
    ["62,5", 62.5],
    ["62.5", 62.5],
    [" 8 ", 8],
    ["0", 0],
    [",5", 0.5],
    ["6,", 6],
    ["-2,5", -2.5],
  ])("%j is %d", (text, value) => {
    expect(parseDecimal(text)).toBe(value);
  });

  it.each(["", " ", "abc", "6,5,5", "1e3", "6 5", "--1", "62,5 kg"])("%j is not a number", (text) => {
    expect(parseDecimal(text)).toBeNaN();
  });

  it("formats with a decimal comma and no trailing zeros", () => {
    expect(formatDecimal(62.5)).toBe("62,5");
    expect(formatDecimal(60)).toBe("60");
    expect(formatDecimal(0.1 + 0.2)).toBe("0,3");
  });
});

describe("steps", () => {
  it("kg steps by the Equipment: 2,5 on the barbell, 1 on the dumbbell rack", () => {
    expect(kgStepOf("equipment.barbell-bench")).toBe(2.5);
    expect(kgStepOf("equipment.squat-rack")).toBe(2.5);
    expect(kgStepOf("equipment.lat-pulldown-machine")).toBe(2.5);
    expect(kgStepOf("equipment.cable-machine")).toBe(2.5);
    expect(kgStepOf("equipment.dumbbell-rack")).toBe(1);
    // Unknown Equipment falls back to 2,5.
    expect(kgStepOf("equipment.rowing-machine")).toBe(2.5);
  });

  it("dumbbell rack: 10 + 1 = 11; barbell: 10 + 2,5 = 12,5", () => {
    expect(stepValue(10, kgStepOf("equipment.dumbbell-rack"), 0, 500)).toBe(11);
    expect(stepValue(10, kgStepOf("equipment.barbell-bench"), 0, 500)).toBe(12.5);
  });

  it("stays within its bounds and starts an unreadable value from the minimum", () => {
    expect(stepValue(1, -2.5, 0, 500)).toBe(0);
    expect(stepValue(499, 2.5, 0, 500)).toBe(500);
    expect(stepValue(1, -1, 1, Infinity)).toBe(1);
    expect(stepValue(Number.NaN, 2.5, 0, 500)).toBe(2.5);
    expect(stepValue(0.1, 0.2, 0, 500)).toBe(0.3);
  });
});

describe("validateSet", () => {
  it("accepts a prefilled Set and a decimal comma", () => {
    expect(validateSet({ weightKg: "60", reps: "8" })).toEqual({ ok: true, values: { weightKg: 60, reps: 8 } });
    expect(validateSet({ weightKg: "62,5", reps: "8" })).toEqual({ ok: true, values: { weightKg: 62.5, reps: 8 } });
    expect(validateSet({ weightKg: "0", reps: "1" })).toEqual({ ok: true, values: { weightKg: 0, reps: 1 } });
    expect(validateSet({ weightKg: "500", reps: "100" }).ok).toBe(true);
  });

  it.each(["", "0", "7,5", "-1", "x"])("reps %j is invalid", (reps) => {
    expect(validateSet({ weightKg: "60", reps })).toEqual({ ok: false, invalid: ["reps"] });
  });

  it.each(["", "-2,5", "500,5", "x"])("kg %j is invalid", (weightKg) => {
    expect(validateSet({ weightKg, reps: "8" })).toEqual({ ok: false, invalid: ["weightKg"] });
  });

  it("lists both, kg first", () => {
    expect(validateSet({ weightKg: "", reps: "0" })).toEqual({ ok: false, invalid: ["weightKg", "reps"] });
  });
});

describe("setNumber", () => {
  it("counts that Exercise's live Sets in the Session; over plan keeps counting", () => {
    const sets = [set(BENCH, 60, 8), set(SQUAT, 80, 5), set(BENCH, 60, 8), set(BENCH, 60, 8, "2026-12-10T18:00:00Z")];
    expect(setNumber(sets, BENCH)).toBe(2);
    expect(setNumber(sets, SQUAT)).toBe(1);
    expect(setNumber(sets, CURL)).toBe(0);
    const four = [...sets, set(BENCH, 60, 8), set(BENCH, 60, 8)];
    expect(setNumber(four, BENCH)).toBe(4);
  });

  it("gives 15 XP per Set", () => {
    expect(XP_PER_SET).toBe(15);
  });
});

describe("setPips", () => {
  const states = (pips: { state: string }[]) => pips.map((p) => p.state);

  it("no Sets: now, then todo, one per planned Set", () => {
    expect(setPips(3, [], BENCH)).toEqual([
      { n: 1, state: "now" },
      { n: 2, state: "todo" },
      { n: 3, state: "todo" },
    ]);
  });

  it("Benkpress 60 × 8 logged, plan 3: done (with its Set), now, todo", () => {
    const first = set(BENCH, 60, 8);
    expect(setPips(3, [set(SQUAT, 80, 5), first], BENCH)).toEqual([
      { n: 1, state: "done", set: first },
      { n: 2, state: "now" },
      { n: 3, state: "todo" },
    ]);
  });

  it("pip n is the n-th live Set, oldest first by id, whatever the input order", () => {
    const [a, b, c] = [set(BENCH, 60, 8), set(BENCH, 62.5, 8), set(BENCH, 65, 6)];
    expect(setPips(3, [c, a, b], BENCH).map((p) => p.set)).toEqual([a, b, c]);
  });

  it("a deleted Set leaves no pip: 2 of 3 live → done, done, now", () => {
    const [a, b, c] = [set(BENCH, 60, 8), set(BENCH, 60, 8, "2026-12-10T18:05:00.000Z"), set(BENCH, 60, 8)];
    const pips = setPips(3, [a, b, c], BENCH);
    expect(states(pips)).toEqual(["done", "done", "now"]);
    expect(pips.map((p) => p.set)).toEqual([a, c, undefined]);
  });

  it("over plan: 4 Sets, plan 3 → 4 done pips, no now pip", () => {
    const sets = Array.from({ length: 4 }, () => set(BENCH, 60, 8));
    const pips = setPips(3, sets, BENCH);
    expect(states(pips)).toEqual(["done", "done", "done", "done"]);
    expect(pips.map((p) => p.n)).toEqual([1, 2, 3, 4]);
  });

  it("exactly the plan: all done, no now pip", () => {
    expect(states(setPips(3, [set(BENCH, 60, 8), set(BENCH, 60, 8), set(BENCH, 60, 8)], BENCH))).toEqual([
      "done",
      "done",
      "done",
    ]);
  });
});

describe("resumeStationIndex", () => {
  const list = stations({
    exercises: [
      { exerciseId: BENCH, plannedSets: 3, equipmentId: "equipment.barbell-bench" },
      { exerciseId: SQUAT, plannedSets: 3, equipmentId: "equipment.squat-rack" },
      { exerciseId: SHOULDER, plannedSets: 3, equipmentId: "equipment.squat-rack" },
      { exerciseId: CURL, plannedSets: 3, equipmentId: "equipment.dumbbell-rack" },
    ],
  });

  it("is undefined with no Sets: Buddy starts at the door", () => {
    expect(resumeStationIndex(list, [])).toBeUndefined();
  });

  it("is the station of the newest live Set", () => {
    expect(resumeStationIndex(list, [set(BENCH, 60, 8), set(CURL, 10, 12)])).toBe(2);
    // Skulderpress shares the rack (station 1).
    expect(resumeStationIndex(list, [set(CURL, 10, 12), set(SHOULDER, 40, 8)])).toBe(1);
    // A deleted newest Set does not count.
    expect(resumeStationIndex(list, [set(BENCH, 60, 8), set(CURL, 10, 12, "2026-12-10T18:00:00Z")])).toBe(0);
  });

  it("is undefined when the Set's Exercise is not in the room", () => {
    expect(resumeStationIndex(list, [set("exercise.unknown", 1, 1)])).toBeUndefined();
  });
});

describe("formatRest", () => {
  it("counts up as m:ss", () => {
    expect(formatRest(0)).toBe("0:00");
    expect(formatRest(45_900)).toBe("0:45");
    expect(formatRest(61_000)).toBe("1:01");
    expect(formatRest(-5)).toBe("0:00");
    expect(formatRest(3_599_999)).toBe("59:59");
  });

  it("counts hours as h:mm:ss from 60 minutes on", () => {
    expect(formatRest(3_600_000)).toBe("1:00:00");
    expect(formatRest(3_661_000)).toBe("1:01:01");
    expect(formatRest(72_197_000)).toBe("20:03:17");
  });
});
