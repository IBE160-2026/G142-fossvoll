import { describe, expect, it } from "vitest";
import { localDate } from "./local-date";

describe("localDate", () => {
  it("2026-12-09T23:30Z in Europe/Oslo is 2026-12-10", () => {
    expect(localDate(new Date("2026-12-09T23:30:00.000Z"), "Europe/Oslo")).toBe("2026-12-10");
  });

  it("follows the zone, not the device", () => {
    const instant = new Date("2026-12-09T23:30:00.000Z");
    expect(localDate(instant, "UTC")).toBe("2026-12-09");
    expect(localDate(instant, "America/New_York")).toBe("2026-12-09");
    expect(localDate(new Date("2026-12-09T10:00:00.000Z"), "Pacific/Kiritimati")).toBe("2026-12-10");
  });

  it("pads month and day", () => {
    expect(localDate(new Date("2027-01-05T12:00:00.000Z"), "Europe/Oslo")).toBe("2027-01-05");
  });

  it("handles summer time (UTC+2 in Oslo)", () => {
    expect(localDate(new Date("2027-06-30T22:30:00.000Z"), "Europe/Oslo")).toBe("2027-07-01");
    expect(localDate(new Date("2027-06-30T21:30:00.000Z"), "Europe/Oslo")).toBe("2027-06-30");
  });
});
