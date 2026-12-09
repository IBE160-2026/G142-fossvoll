import { describe, expect, it } from "vitest";
import { nextWorkout, type RotationSession } from "./rotation";

const A = { id: "w-a", position: 0 };
const B = { id: "w-b", position: 1 };
const ROTATION = [A, B];

const finished = (
  workoutId: string,
  finishedAt: string,
  overrides: Partial<RotationSession> = {},
): RotationSession => ({ workoutId, source: "rotation", finishedAt, loggedSetCount: 3, ...overrides });

describe("nextWorkout", () => {
  it("no finishes: the first Workout", () => {
    expect(nextWorkout(ROTATION, [])).toBe(A);
  });

  it("A finished with ≥ 1 Set: B; after B as well: A", () => {
    const a = finished("w-a", "2026-12-01T18:00:00.000Z", { loggedSetCount: 1 });
    expect(nextWorkout(ROTATION, [a])).toBe(B);
    expect(nextWorkout(ROTATION, [a, finished("w-b", "2026-12-03T18:00:00.000Z")])).toBe(A);
  });

  it("A finished with 0 Sets: still A", () => {
    expect(nextWorkout(ROTATION, [finished("w-a", "2026-12-01T18:00:00.000Z", { loggedSetCount: 0 })])).toBe(A);
  });

  it("B finished via switch: unchanged", () => {
    const switched = finished("w-b", "2026-12-01T18:00:00.000Z", { source: "switch" });
    expect(nextWorkout(ROTATION, [switched])).toBe(A);
    const a = finished("w-a", "2026-11-30T18:00:00.000Z");
    expect(nextWorkout(ROTATION, [a, finished("w-a", "2026-12-01T18:00:00.000Z", { source: "switch" })])).toBe(B);
  });

  it("an open (unfinished) A: still A", () => {
    expect(nextWorkout(ROTATION, [finished("w-a", "", { finishedAt: null })])).toBe(A);
  });

  it("last finished Workout no longer in the Split: the first Workout", () => {
    expect(nextWorkout(ROTATION, [finished("w-gone", "2026-12-01T18:00:00.000Z")])).toBe(A);
  });

  it("takes the latest finish by finishedAt, not by history order", () => {
    const history = [finished("w-b", "2026-12-03T18:00:00.000Z"), finished("w-a", "2026-12-01T18:00:00.000Z")];
    expect(nextWorkout(ROTATION, history)).toBe(A);
  });

  it("follows position order, not array order, and wraps around", () => {
    const C = { id: "w-c", position: 2 };
    const shuffled = [C, A, B];
    expect(nextWorkout(shuffled, [])).toBe(A);
    expect(nextWorkout(shuffled, [finished("w-b", "2026-12-01T18:00:00.000Z")])).toBe(C);
    expect(nextWorkout(shuffled, [finished("w-c", "2026-12-01T18:00:00.000Z")])).toBe(A);
  });

  it("a Split without Workouts has no next Workout", () => {
    expect(nextWorkout([], [])).toBeUndefined();
  });
});
