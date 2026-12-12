import { describe, expect, it } from "vitest";
import { content } from "@/content";
import { workoutName } from "./workout-name";

describe("workoutName", () => {
  it("reads the name from the Workout's template", () => {
    expect(workoutName({ templateId: "workout.full-body-a" }, content)).toBe("Helkropp A");
    expect(workoutName({ templateId: "workout.full-body-b" }, content)).toBe("Helkropp B");
  });

  it("prefers an own name", () => {
    expect(workoutName({ templateId: "", name: "Mine armer" }, content)).toBe("Mine armer");
  });

  it("is undefined for an unknown template", () => {
    expect(workoutName({ templateId: "workout.unknown" }, content)).toBeUndefined();
  });
});
