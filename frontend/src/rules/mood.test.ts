import { describe, expect, it } from "vitest";
import { mood } from "./mood";

// 2026-12-21 is a Monday (W52); the previous Week W51 is 12-14..12-20; W50 is 12-07..12-13.
const TODAY = "2026-12-22";

describe("mood", () => {
  it("is happy by default", () => {
    expect(mood([], undefined, TODAY)).toBe("happy");
    expect(mood(["2026-12-15"], "2026-W40", TODAY)).toBe("happy");
  });
  it("is sad when the whole previous Week had no counting Session", () => {
    expect(mood(["2026-12-09"], "2026-W40", TODAY)).toBe("sad");
    expect(mood([], "2026-W40", TODAY)).toBe("sad");
  });
  it("is happy again as soon as a counting Session exists this Week", () => {
    expect(mood(["2026-12-22"], "2026-W40", TODAY)).toBe("happy");
  });
  it("one Session last Week is enough: missing planned Sessions never makes him sad", () => {
    expect(mood(["2026-12-20"], "2026-W40", TODAY)).toBe("happy");
  });
  it("is never sad when the previous Week is the sign-up Week or earlier", () => {
    expect(mood([], "2026-W51", TODAY)).toBe("happy");
    expect(mood([], "2026-W52", TODAY)).toBe("happy");
    expect(mood([], "2026-W50", TODAY)).toBe("sad");
  });
  it("only counting dates matter, so zero-Set Sessions change nothing", () => {
    // Zero-Set Sessions are not in `dates`: an empty list stays sad.
    expect(mood([], "2026-W40", TODAY)).toBe("sad");
  });
});
