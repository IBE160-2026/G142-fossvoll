import { describe, expect, it } from "vitest";
import { skyAt } from "./sky";

/** A local time today (the rule reads local hours). */
const at = (hours: number, minutes: number) => new Date(2026, 11, 9, hours, minutes, 30);

describe("skyAt", () => {
  it.each([
    [6, 59, "night"],
    [7, 0, "day"],
    [17, 59, "day"],
    [18, 0, "evening"],
    [20, 59, "evening"],
    [21, 0, "night"],
    [0, 0, "night"],
    [12, 0, "day"],
    [23, 59, "night"],
  ] as const)("%i:%i is %s", (h, m, sky) => {
    expect(skyAt(at(h, m))).toBe(sky);
  });
});
