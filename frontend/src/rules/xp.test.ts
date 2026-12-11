import { describe, expect, it } from "vitest";
import { FINISH_BONUS, sessionXp, XP_PER_SET, xpFill, xpTotal } from "./xp";

/** 6 Exercises × 3 planned Sets, as Helkropp A. */
const SIX_BY_THREE = { exercises: Array.from({ length: 6 }, () => ({ plannedSets: 3 })) };

describe("XP rules", () => {
  it("gives 15 per Set and a 50 finish bonus", () => {
    expect(XP_PER_SET).toBe(15);
    expect(FINISH_BONUS).toBe(50);
  });

  it("6 × 3: the bar's total is 320", () => {
    expect(xpTotal(SIX_BY_THREE)).toBe(320);
  });

  it("sums uneven planned Sets", () => {
    expect(xpTotal({ exercises: [{ plannedSets: 4 }, { plannedSets: 2 }, { plannedSets: 5 }] })).toBe(11 * 15 + 50);
    expect(xpTotal({ exercises: [] })).toBe(50);
  });

  it("Session XP: 18 Sets → 320, 20 → 350, 5 → 125", () => {
    expect(sessionXp(18)).toBe(320);
    expect(sessionXp(20)).toBe(350);
    expect(sessionXp(5)).toBe(125);
  });

  it("the fill steps by 15 and caps at the total less the bonus (270) before the Garderobe", () => {
    const total = xpTotal(SIX_BY_THREE);
    expect(xpFill(0, total)).toBe(0);
    expect(xpFill(5, total)).toBe(75);
    expect(xpFill(8, total)).toBe(120);
    expect(xpFill(18, total)).toBe(270);
    expect(xpFill(20, total)).toBe(270);
  });

  it("never goes below 0", () => {
    expect(xpFill(0, FINISH_BONUS)).toBe(0);
    expect(xpFill(3, FINISH_BONUS)).toBe(0);
  });
});
