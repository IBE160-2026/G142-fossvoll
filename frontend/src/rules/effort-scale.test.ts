import { describe, expect, it } from "vitest";
import { DEFAULT_EFFORT_SCALE, EFFORT_SCALES, normalizeEffortScale, parseEffort, validEffort } from "./effort-scale";
import { parseDecimal } from "./logging";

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

describe("parseEffort", () => {
  const parse = (scale: Parameters<typeof parseEffort>[0], text: string) => parseEffort(scale, text, parseDecimal);
  it("treats empty as not chosen", () => {
    for (const scale of EFFORT_SCALES) expect(parse(scale, "  ")).toEqual({ ok: true });
  });
  it("reads RPE in halves from 1 to 10", () => {
    expect(parse("rpe", "8,5")).toEqual({ ok: true, effort: { scale: "rpe", value: 8.5 } });
    expect(parse("rpe", "1")).toEqual({ ok: true, effort: { scale: "rpe", value: 1 } });
    for (const bad of ["0", "0,5", "10,5", "11", "7,25", "x"]) expect(parse("rpe", bad)).toEqual({ ok: false });
  });
  it("reads 1–10 in whole numbers only", () => {
    expect(parse("one-to-ten", "7")).toEqual({ ok: true, effort: { scale: "one-to-ten", value: 7 } });
    for (const bad of ["7,5", "0", "11"]) expect(parse("one-to-ten", bad)).toEqual({ ok: false });
  });
  it("reads Lett/middels/tung by id", () => {
    expect(parse("light-medium-heavy", "heavy")).toEqual({ ok: true, effort: { scale: "light-medium-heavy", value: "heavy" } });
    expect(parse("light-medium-heavy", "tung")).toEqual({ ok: false });
  });
});

describe("validEffort", () => {
  it("accepts well-formed efforts only", () => {
    expect(validEffort({ scale: "rpe", value: 9.5 })).toBe(true);
    expect(validEffort({ scale: "light-medium-heavy", value: "light" })).toBe(true);
    expect(validEffort({ scale: "rpe", value: 11 })).toBe(false);
    expect(validEffort({ scale: "one-to-ten", value: 2.5 })).toBe(false);
    expect(validEffort({ scale: "x", value: 1 })).toBe(false);
    expect(validEffort({ scale: "light-medium-heavy", value: 2 })).toBe(false);
    expect(validEffort(undefined)).toBe(false);
  });
});
