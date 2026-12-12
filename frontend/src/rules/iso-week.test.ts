import { describe, expect, it } from "vitest";
import { localDate } from "./local-date";
import { isoWeek } from "./iso-week";

describe("isoWeek", () => {
  it.each([
    ["2026-12-12", "2026-W50"],
    ["2026-12-13", "2026-W50"],
    ["2026-12-14", "2026-W51"],
    ["2026-01-01", "2026-W01"],
    ["2024-12-30", "2025-W01"],
    ["2027-01-01", "2026-W53"],
    ["2021-01-03", "2020-W53"],
    ["2021-01-04", "2021-W01"],
    ["2024-02-29", "2024-W09"],
  ])("%s is %s", (date, week) => {
    expect(isoWeek(date)).toBe(week);
  });

  it("sorts as text", () => {
    expect(isoWeek("2026-03-02") < isoWeek("2026-11-02")).toBe(true);
    expect(isoWeek("2026-12-28") < isoWeek("2027-01-04")).toBe(true);
  });

  it("splits Sunday 23:30 and Monday 00:30 in the device time zone", () => {
    const week = (iso: string) => isoWeek(localDate(new Date(iso), "Europe/Oslo"));
    // Sun 2026-12-13 23:30 and Mon 2026-12-14 00:30, Oslo (UTC+1).
    expect(week("2026-12-13T22:30:00Z")).toBe("2026-W50");
    expect(week("2026-12-13T23:30:00Z")).toBe("2026-W51");
  });

  it("rejects text that is not a date", () => {
    expect(() => isoWeek("12.12.2026")).toThrow(RangeError);
  });
});
