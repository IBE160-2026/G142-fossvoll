import { describe, expect, it } from "vitest";
import { setGroups } from "./session-detail";

const set = (id: string, exerciseId: string, edited = false, deletedAt: string | null = null) => ({
  id,
  exerciseId,
  loggedAt: "2026-12-01T10:00:00.000Z",
  updatedAt: edited ? "2026-12-02T10:00:00.000Z" : "2026-12-01T10:00:00.000Z",
  deletedAt,
});
const snapshot = [
  { exerciseId: "a", equipmentId: "eq-a" },
  { exerciseId: "b", equipmentId: "eq-b" },
];

describe("setGroups", () => {
  it("groups by Exercise in snapshot order and numbers each group from 1, oldest first", () => {
    const groups = setGroups(snapshot, [set("3", "b"), set("2", "a"), set("1", "a")]);
    expect(groups.map((g) => g.exerciseId)).toEqual(["a", "b"]);
    expect(groups[0]!.sets.map((s) => [s.n, s.set.id])).toEqual([
      [1, "1"],
      [2, "2"],
    ]);
    expect(groups[0]!.equipmentId).toBe("eq-a");
  });
  it("flags an edited Set only when it changed after it was logged", () => {
    const [g] = setGroups(snapshot, [set("1", "a"), set("2", "a", true)]);
    expect(g!.sets.map((s) => s.edited)).toEqual([false, true]);
  });
  it("skips deleted Sets and renumbers the later ones", () => {
    const [g] = setGroups(snapshot, [set("1", "a"), set("2", "a", false, "2026-12-03T00:00:00Z"), set("3", "a")]);
    expect(g!.sets.map((s) => [s.n, s.set.id])).toEqual([
      [1, "1"],
      [2, "3"],
    ]);
  });
  it("puts an Exercise outside the snapshot after it, without equipment", () => {
    const groups = setGroups(snapshot, [set("1", "z"), set("2", "b")]);
    expect(groups.map((g) => g.exerciseId)).toEqual(["b", "z"]);
    expect(groups[1]!.equipmentId).toBeUndefined();
  });
  it("is empty for a zero-Set Session", () => {
    expect(setGroups(snapshot, [])).toEqual([]);
    expect(setGroups(snapshot, [set("1", "a", false, "2026-12-03T00:00:00Z")])).toEqual([]);
  });
});
