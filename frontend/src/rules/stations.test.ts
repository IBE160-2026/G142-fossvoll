import { describe, expect, it } from "vitest";
import { content, SEED_SPLIT_ID } from "@/content";
import type { SnapshotExercise } from "./session";
import { sessionProgress, stationCurrentExercise, stations } from "./stations";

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

  it("a tag shows its station's first Exercise", () => {
    const [, rack] = stations(snapshotOf("workout.full-body-a"));
    expect(stationCurrentExercise(rack).number).toBe(2);
  });
});

describe("sessionProgress", () => {
  it("is Øvelse 1 av 6 at the start of Helkropp A", () => {
    expect(sessionProgress(snapshotOf("workout.full-body-a"))).toEqual({ next: 1, total: 6 });
  });

  it("has no next Exercise for an empty snapshot", () => {
    expect(sessionProgress({ exercises: [] })).toEqual({ next: undefined, total: 0 });
  });
});
