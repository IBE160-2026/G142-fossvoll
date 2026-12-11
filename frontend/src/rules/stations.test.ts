import { describe, expect, it } from "vitest";
import { content, SEED_SPLIT_ID } from "@/content";
import type { SnapshotExercise } from "./session";
import type { LoggedSet } from "./logging";
import {
  exerciseDone,
  exerciseState,
  nextExercise,
  notDoneCount,
  sessionProgress,
  stationCurrentExercise,
  stationDone,
  stations,
  stationState,
} from "./stations";

/** The seed Workout as a snapshot, with each Exercise's Equipment from the content. */
function snapshotOf(templateId: string): { exercises: SnapshotExercise[] } {
  const workout = content.splits.find((s) => s.id === SEED_SPLIT_ID)!.workouts.find((w) => w.id === templateId)!;
  return {
    exercises: workout.exercises.map(({ exerciseId, plannedSets }) => ({
      exerciseId,
      plannedSets,
      equipmentId: content.exercises.find((e) => e.id === exerciseId)!.equipmentId,
    })),
  };
}

const rows = (snapshot: { exercises: SnapshotExercise[] }) =>
  stations(snapshot).map((s) => [s.equipmentId.replace("equipment.", ""), s.exercises.map((e) => e.number)]);

describe("stations", () => {
  it("Helkropp A (bench, squat, shoulder, curl, lat, triceps): 5 stations, the rack shared by 2 and 3", () => {
    expect(rows(snapshotOf("workout.full-body-a"))).toEqual([
      ["barbell-bench", [1]],
      ["squat-rack", [2, 3]],
      ["dumbbell-rack", [4]],
      ["lat-pulldown-machine", [5]],
      ["cable-machine", [6]],
    ]);
  });

  it("Helkropp B (squat, lat, bench, triceps, shoulder, curl): ordered by each type's first Exercise", () => {
    expect(rows(snapshotOf("workout.full-body-b"))).toEqual([
      ["squat-rack", [1, 5]],
      ["lat-pulldown-machine", [2]],
      ["barbell-bench", [3]],
      ["cable-machine", [4]],
      ["dumbbell-rack", [6]],
    ]);
  });

  it("keeps each Exercise's id and planned Sets", () => {
    const [bench, rack] = stations(snapshotOf("workout.full-body-a"));
    expect(bench.exercises).toEqual([{ exerciseId: "exercise.bench-press-barbell", plannedSets: 3, number: 1 }]);
    expect(rack.exercises.map((e) => e.exerciseId)).toEqual([
      "exercise.squat-barbell",
      "exercise.shoulder-press-barbell",
    ]);
  });

  it("an empty snapshot has no stations; one Equipment gives one station", () => {
    expect(stations({ exercises: [] })).toEqual([]);
    const same = (exerciseId: string) => ({ exerciseId, plannedSets: 2, equipmentId: "equipment.x" });
    expect(stations({ exercises: [same("a"), same("b"), same("c")] })).toEqual([
      {
        equipmentId: "equipment.x",
        exercises: [
          { exerciseId: "a", plannedSets: 2, number: 1 },
          { exerciseId: "b", plannedSets: 2, number: 2 },
          { exerciseId: "c", plannedSets: 2, number: 3 },
        ],
      },
    ]);
  });
});

// ---------- Room progress (Story 1.8) ----------

const A = snapshotOf("workout.full-body-a");
const BENCH = "exercise.bench-press-barbell";
const SQUAT = "exercise.squat-barbell";
const SHOULDER = "exercise.shoulder-press-barbell";

let ids = 0;
/** `count` live Sets of an Exercise, with ids in logging order. */
const logged = (exerciseId: string, count: number): LoggedSet[] =>
  Array.from({ length: count }, () => ({
    id: String(++ids).padStart(8, "0"),
    exerciseId,
    weightKg: 60,
    reps: 8,
    deletedAt: null,
  }));
/** Every Exercise of Helkropp A at its plan. */
const allDone = () => A.exercises.flatMap((e) => logged(e.exerciseId, e.plannedSets));

describe("progress rules", () => {
  const [bench, rack, dumbbells, , cable] = stations(A);

  it("fresh Session: nothing done, Exercise 1 next, the bench next, the rest later", () => {
    expect(sessionProgress(A, [])).toEqual({ next: 1, total: 6 });
    expect(nextExercise(A, [])).toEqual({ exerciseId: BENCH, plannedSets: 3, number: 1 });
    expect(stationState(bench, [], 1)).toBe("next");
    expect(stationState(rack, [], 1)).toBe("later");
    expect(stationCurrentExercise(rack, []).number).toBe(2);
    expect(stations(A).map((s) => notDoneCount(s, []))).toEqual([1, 2, 1, 1, 1]);
  });

  it("partly done: Benkpress 2 of 3 is not done and stays next", () => {
    const sets = logged(BENCH, 2);
    expect(exerciseDone(bench.exercises[0], sets)).toBe(false);
    expect(sessionProgress(A, sets).next).toBe(1);
    expect(stationState(bench, sets, 1)).toBe("next");
  });

  it("bench and Knebøy done: Skulderpress, the rack's other Exercise, is next", () => {
    const sets = [...logged(BENCH, 3), ...logged(SQUAT, 3)];
    expect(sessionProgress(A, sets).next).toBe(3);
    expect(exerciseState(rack.exercises[0], sets, 3)).toBe("done");
    expect(exerciseState(rack.exercises[1], sets, 3)).toBe("next");
    expect(stationState(rack, sets, 3)).toBe("next");
  });

  it("bench done: done at 3 of 3; next moves to the rack", () => {
    const sets = logged(BENCH, 3);
    expect(exerciseDone(bench.exercises[0], sets)).toBe(true);
    expect(stationDone(bench, sets)).toBe(true);
    const { next } = sessionProgress(A, sets);
    expect(next).toBe(2);
    expect(stationState(bench, sets, next)).toBe("done");
    expect(stationState(rack, sets, next)).toBe("next");
    expect(notDoneCount(bench, sets)).toBe(0);
  });

  it("deleted Sets do not count", () => {
    const sets = logged(BENCH, 3).map((s, i) => (i === 0 ? { ...s, deletedAt: "2026-12-10T10:00:00.000Z" } : s));
    expect(exerciseDone(bench.exercises[0], sets)).toBe(false);
  });

  it("next may sit at a station already visited: Knebøy done first leaves Benkpress next", () => {
    const sets = logged(SQUAT, 3);
    expect(sessionProgress(A, sets).next).toBe(1);
    expect(stationState(rack, sets, 1)).toBe("later");
    expect(exerciseState(rack.exercises[0], sets, 1)).toBe("done");
    expect(exerciseState(rack.exercises[1], sets, 1)).toBe("later");
  });

  it("shared station: the tag shows the active Exercise, else the first not-done one there", () => {
    expect(stationCurrentExercise(rack, [], SHOULDER).exerciseId).toBe(SHOULDER);
    const squatDone = logged(SQUAT, 3);
    expect(stationCurrentExercise(rack, squatDone).exerciseId).toBe(SHOULDER);
    // Over plan: the sheet stays on Knebøy, so the tag does too.
    expect(stationCurrentExercise(rack, [...squatDone, ...logged(SQUAT, 1)], SQUAT).exerciseId).toBe(SQUAT);
    // An active id from another station is ignored.
    expect(stationCurrentExercise(rack, [], BENCH).exerciseId).toBe(SQUAT);
    expect(notDoneCount(rack, squatDone)).toBe(1);
  });

  it("all done: no next, every station done, each tag on its last Exercise", () => {
    const sets = allDone();
    expect(nextExercise(A, sets)).toBeUndefined();
    expect(sessionProgress(A, sets)).toEqual({ next: undefined, total: 6 });
    for (const station of stations(A)) {
      expect(stationState(station, sets, undefined)).toBe("done");
      expect(notDoneCount(station, sets)).toBe(0);
    }
    expect(stationCurrentExercise(rack, sets).exerciseId).toBe(SHOULDER);
    expect(stationCurrentExercise(dumbbells, sets).number).toBe(4);
    expect(stationCurrentExercise(cable, sets).number).toBe(6);
  });

  it("an empty snapshot has no next Exercise", () => {
    expect(sessionProgress({ exercises: [] }, [])).toEqual({ next: undefined, total: 0 });
  });
});
