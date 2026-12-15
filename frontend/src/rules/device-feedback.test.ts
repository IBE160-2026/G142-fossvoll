import { describe, expect, it } from "vitest";
import { CUES, VIBRATION, resolveAnimations } from "./device-feedback";

describe("resolveAnimations", () => {
  it("follows the system until the User picks", () => {
    expect(resolveAnimations(null, true)).toBe(false);
    expect(resolveAnimations(undefined, false)).toBe(true);
  });
  it("lets the User's pick win over the system either way", () => {
    expect(resolveAnimations(true, true)).toBe(true);
    expect(resolveAnimations(false, false)).toBe(false);
  });
});

describe("cues", () => {
  it("keeps every cue under a second", () => {
    for (const notes of Object.values(CUES)) {
      for (const n of notes) expect(n.at + n.length).toBeLessThan(1);
    }
  });
  it("vibrates only for a logged Set (one tap) and the finish (a double tap)", () => {
    expect(Object.keys(VIBRATION).sort()).toEqual(["finish", "set"]);
    expect(VIBRATION.set).toHaveLength(1);
    expect(VIBRATION.finish).toHaveLength(3);
  });
});
