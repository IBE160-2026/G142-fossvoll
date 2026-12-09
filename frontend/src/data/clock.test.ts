import { describe, expect, it } from "vitest";
import { stampEditable } from "./clock";

const NOW = Date.parse("2026-12-08T20:00:00.000Z");

describe("stampEditable", () => {
  it("uses now for a new record", () => {
    expect(stampEditable(undefined, NOW)).toBe("2026-12-08T20:00:00.000Z");
    expect(stampEditable(null, NOW)).toBe("2026-12-08T20:00:00.000Z");
  });

  it("uses now when it is later than the previous write", () => {
    expect(stampEditable("2026-12-08T19:00:00.000Z", NOW)).toBe("2026-12-08T20:00:00.000Z");
  });

  it("adds 1 ms for two writes in the same millisecond", () => {
    expect(stampEditable("2026-12-08T20:00:00.000Z", NOW)).toBe("2026-12-08T20:00:00.001Z");
  });

  it("adds 1 ms to the previous write when the clock went backwards", () => {
    expect(stampEditable("2026-12-08T21:30:00.000Z", NOW)).toBe("2026-12-08T21:30:00.001Z");
  });

  it("is UTC ISO 8601", () => {
    expect(stampEditable(undefined, NOW)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });
});
