import { describe, expect, it } from "vitest";
import { level } from "./level";

describe("level", () => {
  it("starts at 1", () => {
    expect(level([])).toBe(1);
  });

  it("is 1 + the finishes with ≥ 1 Set", () => {
    expect(level([{ loggedSetCount: 18 }])).toBe(2);
    expect(level([{ loggedSetCount: 1 }, { loggedSetCount: 0 }, { loggedSetCount: 5 }])).toBe(3);
  });

  it("zero-Set finishes give no Level", () => {
    expect(level([{ loggedSetCount: 0 }, { loggedSetCount: 0 }])).toBe(1);
  });
});
