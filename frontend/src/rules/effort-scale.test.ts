import { describe, expect, it } from "vitest";
import { DEFAULT_EFFORT_SCALE, EFFORT_SCALES, normalizeEffortScale } from "./effort-scale";

describe("normalizeEffortScale", () => {
  it("defaults to Lett/middels/tung", () => {
    expect(DEFAULT_EFFORT_SCALE).toBe("light-medium-heavy");
    expect(normalizeEffortScale(undefined)).toBe("light-medium-heavy");
  });
  it("keeps every known scale", () => {
    for (const scale of EFFORT_SCALES) expect(normalizeEffortScale(scale)).toBe(scale);
  });
  it("treats an unknown value as the default", () => {
    expect(normalizeEffortScale("x")).toBe("light-medium-heavy");
    expect(normalizeEffortScale(7)).toBe("light-medium-heavy");
    expect(normalizeEffortScale(null)).toBe("light-medium-heavy");
  });
});
