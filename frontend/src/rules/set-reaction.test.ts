import { describe, expect, it } from "vitest";
import { CHEER_MS, LIFT_MS, REACTION_POSE, SIP_MS, reactionPhaseAt, reactionSteps } from "./set-reaction";

describe("reactionSteps", () => {
  it("lifts 1.2 s, cheers 0.7 s, then sips during rest", () => {
    expect(LIFT_MS).toBe(1200);
    expect(CHEER_MS).toBe(700);
    expect(reactionSteps(false).map((s) => s.phase)).toEqual(["lift", "cheer", "sip"]);
  });
  it("is one static cheer frame under reduced motion: no lift, no sip", () => {
    const steps = reactionSteps(true);
    expect(steps.map((s) => s.phase)).toEqual(["cheer"]);
    expect(steps[0].ms).toBe(LIFT_MS + CHEER_MS);
  });
  it("lets the sip end, so rest is never a loop that runs for minutes", () => {
    expect(SIP_MS).toBeLessThanOrEqual(30_000);
  });
  it("names a pose for every phase", () => {
    expect(Object.keys(REACTION_POSE).sort()).toEqual(["cheer", "lift", "sip"]);
  });
});

describe("reactionPhaseAt", () => {
  it("follows the steps by elapsed time", () => {
    expect(reactionPhaseAt(0, false)).toBe("lift");
    expect(reactionPhaseAt(LIFT_MS - 1, false)).toBe("lift");
    expect(reactionPhaseAt(LIFT_MS, false)).toBe("cheer");
    expect(reactionPhaseAt(LIFT_MS + CHEER_MS - 1, false)).toBe("cheer");
    expect(reactionPhaseAt(LIFT_MS + CHEER_MS, false)).toBe("sip");
    expect(reactionPhaseAt(LIFT_MS + CHEER_MS + SIP_MS, false)).toBeNull();
  });
  it("is the static cheer for the whole short beat under reduced motion", () => {
    expect(reactionPhaseAt(0, true)).toBe("cheer");
    expect(reactionPhaseAt(LIFT_MS + CHEER_MS - 1, true)).toBe("cheer");
    expect(reactionPhaseAt(LIFT_MS + CHEER_MS, true)).toBeNull();
  });
  it("is nothing before a Set is logged", () => {
    expect(reactionPhaseAt(-1, false)).toBeNull();
  });
});
