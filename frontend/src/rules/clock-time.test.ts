import { describe, expect, it } from "vitest";
import { clockTime } from "./clock-time";

describe("clockTime", () => {
  it("shows the time in the given time zone on a 24-hour clock", () => {
    expect(clockTime("2026-12-14T13:02:00.000Z", "Europe/Oslo")).toBe("14:02");
    expect(clockTime("2026-07-14T13:02:00.000Z", "Europe/Oslo")).toBe("15:02");
    expect(clockTime("2026-12-14T23:05:00.000Z", "UTC")).toBe("23:05");
  });
  it("pads and shows midnight as 00", () => {
    expect(clockTime("2026-12-14T00:07:00.000Z", "UTC")).toBe("00:07");
  });
  it("is empty for something that is not a time", () => {
    expect(clockTime("x", "UTC")).toBe("");
  });
});
