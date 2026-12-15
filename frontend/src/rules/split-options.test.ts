import { describe, expect, it } from "vitest";
import { content } from "@/content";
import { eligibleExercises, splitOptions } from "./split-options";

const byId = new Map(content.exercises.map((e) => [e.id, e]));
const exerciseIds = (o: ReturnType<typeof splitOptions>[number]) => o.workouts.flatMap((w) => w.exercises.map((e) => e.exerciseId));

describe("splitOptions", () => {
  it("goal 3, no Equipment: 2–3 options, the first with 3 Workouts a week", () => {
    const options = splitOptions({ focus: ["bein"], weeklyGoal: 3 }, content);
    expect(options.length).toBeGreaterThanOrEqual(2);
    expect(options.length).toBeLessThanOrEqual(3);
    expect(options[0].perWeek).toBe(3);
    expect(options[0].templateId).toBe("split.push-pull-legs");
    // Untouched templates when nothing is ticked.
    expect(options[0].workouts).toEqual(content.splits.find((s) => s.id === "split.push-pull-legs")!.workouts);
  });

  it("Weekly Goals of 4–7 get a template with that many Workouts, or the closest one (Story: FR-8 gap)", () => {
    const first = (weeklyGoal: number) => splitOptions({ focus: [], weeklyGoal }, content)[0].perWeek;
    expect(first(4)).toBe(4);
    expect(first(5)).toBe(5);
    expect(first(6)).toBe(6);
    expect(first(7)).toBe(6);
    expect(splitOptions({ focus: [], weeklyGoal: 5 }, content).filter((o) => o.perWeek === 5)).toHaveLength(2);
  });

  it("no goal counts as Weekly Goal 3 and no focus", () => {
    expect(splitOptions({ focus: [] }, content)).toEqual(splitOptions({ focus: [], weeklyGoal: 3 }, content));
  });

  it("ranks by distance to the Weekly Goal, then focus overlap, then content order", () => {
    const two = splitOptions({ focus: [], weeklyGoal: 2 }, content).map((o) => o.templateId);
    expect(two).toEqual(["split.full-body-ab", "split.upper-lower", "split.push-pull-legs"]);
    const data = {
      exercises: content.exercises,
      splits: [
        { id: "split.a", name: "A", perWeek: 2, workouts: [content.splits[0].workouts[0], content.splits[0].workouts[1]] },
        {
          id: "split.b",
          name: "B",
          perWeek: 2,
          workouts: [
            { id: "workout.b1", name: "B1", exercises: [{ exerciseId: "exercise.squat-barbell", plannedSets: 3 }] },
            { id: "workout.b2", name: "B2", exercises: [{ exerciseId: "exercise.lunge-dumbbell", plannedSets: 3 }] },
          ],
        },
      ],
    };
    // Equal distance: focus overlap decides (A trains bryst, B does not), else content order.
    expect(splitOptions({ focus: ["bryst"], weeklyGoal: 2 }, data).map((o) => o.templateId)).toEqual(["split.a", "split.b"]);
    const reversed = { ...data, splits: [data.splits[1], data.splits[0]] };
    expect(splitOptions({ focus: ["bryst"], weeklyGoal: 2 }, reversed).map((o) => o.templateId)).toEqual(["split.a", "split.b"]);
    expect(splitOptions({ focus: [], weeklyGoal: 2 }, reversed).map((o) => o.templateId)).toEqual(["split.b", "split.a"]);
  });

  it("goals 1–3 never get more than 3 Workouts a week; a goal of 1 ranks the smallest first", () => {
    for (const weeklyGoal of [1, 2, 3]) {
      for (const o of splitOptions({ focus: [], weeklyGoal }, content)) expect(o.perWeek).toBeLessThanOrEqual(3);
    }
    expect(splitOptions({ focus: [], weeklyGoal: 1 }, content)[0].perWeek).toBe(2);
  });

  it("only dumbbells ticked: every Exercise left is on the dumbbell rack, none empty", () => {
    const options = splitOptions({ focus: [], weeklyGoal: 3, equipment: ["equipment.dumbbell-rack"] }, content);
    expect(options.length).toBeGreaterThanOrEqual(2);
    for (const o of options) {
      for (const w of o.workouts) expect(w.exercises.length).toBeGreaterThan(0);
      for (const id of exerciseIds(o)) expect(byId.get(id)!.equipmentId).toBe("equipment.dumbbell-rack");
    }
  });

  it("swaps within the muscle group and never repeats an Exercise in a Workout", () => {
    const [first] = splitOptions({ focus: [], weeklyGoal: 3, equipment: ["equipment.dumbbell-rack"] }, content);
    for (const w of first.workouts) {
      const ids = w.exercises.map((e) => e.exerciseId);
      expect(new Set(ids).size).toBe(ids.length);
    }
    const push = first.workouts[0];
    expect(push.exercises.map((e) => byId.get(e.exerciseId)!.group)).toEqual(["bryst", "skuldre", "bryst", "skuldre", "armer"]);
  });

  it("keeps the planned Set counts", () => {
    const options = splitOptions({ focus: [], weeklyGoal: 3, equipment: ["equipment.cable-machine"] }, content);
    for (const o of options) for (const w of o.workouts) for (const e of w.exercises) expect(e.plannedSets).toBe(3);
  });

  it("skips a template that would leave a Workout empty", () => {
    const data = {
      exercises: [
        { id: "exercise.a", name: "A", equipmentId: "equipment.x", group: "bein" as const, weightType: "machine" as const },
        { id: "exercise.b", name: "B", equipmentId: "equipment.y", group: "rygg" as const, weightType: "machine" as const },
        { id: "exercise.c", name: "C", equipmentId: "equipment.y", group: "rygg" as const, weightType: "machine" as const },
      ],
      splits: [
        { id: "split.1", name: "1", perWeek: 1, workouts: [{ id: "workout.1", name: "1", exercises: [{ exerciseId: "exercise.a", plannedSets: 3 }] }] },
        { id: "split.2", name: "2", perWeek: 1, workouts: [{ id: "workout.2", name: "2", exercises: [{ exerciseId: "exercise.b", plannedSets: 3 }] }] },
        { id: "split.3", name: "3", perWeek: 1, workouts: [{ id: "workout.3", name: "3", exercises: [{ exerciseId: "exercise.c", plannedSets: 3 }] }] },
      ],
    };
    const options = splitOptions({ focus: [], weeklyGoal: 1, equipment: ["equipment.y"] }, data);
    expect(options.map((o) => o.templateId)).toEqual(["split.2", "split.3"]);
  });

  it("fewer than 2 fit: fills with the remaining templates ignoring the Equipment", () => {
    const data = {
      exercises: [
        { id: "exercise.a", name: "A", equipmentId: "equipment.x", group: "bein" as const, weightType: "machine" as const },
        { id: "exercise.b", name: "B", equipmentId: "equipment.y", group: "rygg" as const, weightType: "machine" as const },
      ],
      splits: [
        { id: "split.1", name: "1", perWeek: 1, workouts: [{ id: "workout.1", name: "1", exercises: [{ exerciseId: "exercise.a", plannedSets: 3 }] }] },
        { id: "split.2", name: "2", perWeek: 1, workouts: [{ id: "workout.2", name: "2", exercises: [{ exerciseId: "exercise.b", plannedSets: 3 }] }] },
      ],
    };
    const options = splitOptions({ focus: [], weeklyGoal: 1, equipment: ["equipment.y"] }, data);
    expect(options.map((o) => o.templateId)).toEqual(["split.2", "split.1"]);
    expect(options[1].workouts[0].exercises.map((e) => e.exerciseId)).toEqual(["exercise.a"]);
  });

  it("always gives options with every Equipment combination of one type", () => {
    for (const e of content.equipment) {
      const options = splitOptions({ focus: [], weeklyGoal: 3, equipment: [e.id] }, content);
      expect(options.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("eligibleExercises", () => {
  it("lists Exercises not taken that fit the Equipment, in content order", () => {
    const list = eligibleExercises(["exercise.lunge-dumbbell"], ["equipment.dumbbell-rack"], content);
    expect(list.length).toBeGreaterThan(0);
    expect(list.map((e) => e.id)).not.toContain("exercise.lunge-dumbbell");
    for (const e of list) expect(e.equipmentId).toBe("equipment.dumbbell-rack");
  });

  it("with no Equipment ticked everything not taken is eligible", () => {
    expect(eligibleExercises([], [], content)).toHaveLength(content.exercises.length);
  });
});
