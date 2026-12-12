import { describe, expect, it } from "vitest";
import { addExercise, moveExercise, removeExercise, setPlannedSets, validOwnWorkoutName, validPlannedSets } from "./workout-edit";

const list = [
  { exerciseId: "a", plannedSets: 3 },
  { exerciseId: "b", plannedSets: 2 },
  { exerciseId: "c", plannedSets: 4 },
];
const ids = (l: { exerciseId: string }[]) => l.map((e) => e.exerciseId);

describe("moveExercise", () => {
  it("moves down and up", () => {
    expect(ids(moveExercise(list, "a", "down"))).toEqual(["b", "a", "c"]);
    expect(ids(moveExercise(list, "c", "up"))).toEqual(["a", "c", "b"]);
  });
  it("returns an equal list on an edge move or unknown id, never the same array", () => {
    for (const out of [moveExercise(list, "a", "up"), moveExercise(list, "c", "down"), moveExercise(list, "x", "up")]) {
      expect(out).toEqual(list);
      expect(out).not.toBe(list);
    }
  });
  it("does not mutate the input", () => {
    moveExercise(list, "a", "down");
    expect(ids(list)).toEqual(["a", "b", "c"]);
  });
});

describe("removeExercise / setPlannedSets", () => {
  it("removes one Exercise", () => {
    expect(ids(removeExercise(list, "b"))).toEqual(["a", "c"]);
  });
  it("sets one count and keeps order", () => {
    const out = setPlannedSets(list, "b", 5);
    expect(out.map((e) => e.plannedSets)).toEqual([3, 5, 4]);
    expect(list[1].plannedSets).toBe(2);
  });
});

describe("validPlannedSets", () => {
  it("accepts whole numbers 1 to 10 only", () => {
    expect([1, 10, 5].every(validPlannedSets)).toBe(true);
    expect([0, 11, 2.5, NaN].some(validPlannedSets)).toBe(false);
  });
});

describe("addExercise", () => {
  it("appends with 3 planned Sets by default, or the given count", () => {
    expect(addExercise(list, "d")).toEqual([...list, { exerciseId: "d", plannedSets: 3 }]);
    expect(addExercise(list, "d", 5).at(-1)).toEqual({ exerciseId: "d", plannedSets: 5 });
  });
  it("never duplicates, and never returns the same array", () => {
    const out = addExercise(list, "b");
    expect(out).toEqual(list);
    expect(out).not.toBe(list);
  });
  it("adds to an empty list", () => {
    expect(addExercise([], "a")).toEqual([{ exerciseId: "a", plannedSets: 3 }]);
  });
});

describe("validOwnWorkoutName", () => {
  it("trims and accepts 1-40 characters", () => {
    expect(validOwnWorkoutName("  Armer ")).toBe("Armer");
    expect(validOwnWorkoutName("x".repeat(40))).toBe("x".repeat(40));
  });
  it("rejects blank and too long", () => {
    expect(validOwnWorkoutName("   ")).toBeNull();
    expect(validOwnWorkoutName("x".repeat(41))).toBeNull();
  });
});
