import { describe, expect, it } from "vitest";
import { content, type WorkoutTemplate } from "@/content";
import { applyAdaptations, FEWER_SETS, FOCUS_FIRST, SHORTER_WORKOUTS } from "./adaptations";

const exercise = (id: string, plannedSets = 3) => ({ exerciseId: id, plannedSets });
const group = (id: string) => content.exercises.find((e) => e.id === id)!.group;

// Exercises of known groups, so focus is checkable: two legs, two back, two chest.
const legs = content.exercises.filter((e) => e.group === "bein").slice(0, 2).map((e) => e.id);
const back = content.exercises.filter((e) => e.group === "rygg").slice(0, 2).map((e) => e.id);
const chest = content.exercises.filter((e) => e.group === "bryst").slice(0, 2).map((e) => e.id);

const workout = (ids: string[], sets = 3): WorkoutTemplate => ({ id: "w", name: "W", exercises: ids.map((id) => exercise(id, sets)) });
const ids = (w: WorkoutTemplate) => w.exercises.map((e) => e.exerciseId);

describe("adaptation.fewer-sets", () => {
  it("takes planned Sets above 2 down by one and leaves 2 or fewer alone", () => {
    const w: WorkoutTemplate = { id: "w", name: "W", exercises: [exercise("a", 3), exercise("b", 4), exercise("c", 2), exercise("d", 1)] };
    const [out] = applyAdaptations([FEWER_SETS], [w], [], content);
    expect(out.exercises.map((e) => e.plannedSets)).toEqual([2, 3, 2, 1]);
  });
});

describe("adaptation.shorter-workouts", () => {
  it("drops the last Exercise while at least 4 remain", () => {
    const [out] = applyAdaptations([SHORTER_WORKOUTS], [workout([...legs, ...back, ...chest])], [], content);
    expect(ids(out)).toEqual([...legs, ...back, chest[0]]);
  });
  it("never goes below 4", () => {
    const four = workout([...legs, ...back]);
    expect(ids(applyAdaptations([SHORTER_WORKOUTS], [four], [], content)[0])).toEqual([...legs, ...back]);
    const three = workout([legs[0], back[0], chest[0]]);
    expect(ids(applyAdaptations([SHORTER_WORKOUTS], [three], [], content)[0])).toHaveLength(3);
  });
});

describe("adaptation.focus-first", () => {
  it("moves focus Exercises to the top, each part in its own order, and removes nothing", () => {
    const [out] = applyAdaptations([FOCUS_FIRST], [workout([...chest, ...legs, ...back])], ["rygg", "bein"], content);
    expect(ids(out)).toEqual([...legs, ...back, ...chest]);
    expect(out.exercises).toHaveLength(6);
    for (const id of ids(out).slice(0, 4)) expect(["bein", "rygg"]).toContain(group(id));
  });
  it("changes nothing for hele kroppen or no focus", () => {
    const w = workout([...chest, ...legs]);
    expect(ids(applyAdaptations([FOCUS_FIRST], [w], ["hele-kroppen"], content)[0])).toEqual(ids(w));
    expect(ids(applyAdaptations([FOCUS_FIRST], [w], [], content)[0])).toEqual(ids(w));
  });
});

describe("applying several", () => {
  const w = workout([...chest, ...legs, ...back], 3);

  it("is the same whatever order the ids come in", () => {
    const a = applyAdaptations([SHORTER_WORKOUTS, FOCUS_FIRST, FEWER_SETS], [w], ["bein"], content);
    const b = applyAdaptations([FEWER_SETS, FOCUS_FIRST, SHORTER_WORKOUTS], [w], ["bein"], content);
    expect(a).toEqual(b);
  });

  it("focus runs before shorter, so a shortened Workout drops a non-focus Exercise", () => {
    const [out] = applyAdaptations([FOCUS_FIRST, SHORTER_WORKOUTS], [w], ["bein"], content);
    expect(ids(out)).toHaveLength(5);
    expect(ids(out).slice(0, 2)).toEqual(legs);
  });

  it("ignores an id it does not know, and never changes its input", () => {
    const before = JSON.stringify(w);
    expect(applyAdaptations(["adaptation.invented"], [w], [], content)).toEqual([w]);
    applyAdaptations([FEWER_SETS, SHORTER_WORKOUTS, FOCUS_FIRST], [w], ["bein"], content);
    expect(JSON.stringify(w)).toBe(before);
  });
});
