import { describe, expect, it } from "vitest";
import { CUES, VIBRATION, inJoystickZone, resolveAnimations } from "./device-feedback";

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

describe("inJoystickZone", () => {
  it("starts the Joystick in the left 60 % for Venstre and the right 60 % for Høyre", () => {
    expect(inJoystickZone(10, 100, "left")).toBe(true);
    expect(inJoystickZone(60, 100, "left")).toBe(true);
    expect(inJoystickZone(61, 100, "left")).toBe(false);
    expect(inJoystickZone(39, 100, "right")).toBe(false);
    expect(inJoystickZone(40, 100, "right")).toBe(true);
    expect(inJoystickZone(95, 100, "right")).toBe(true);
  });
  it("lets the middle work for both sides", () => {
    expect(inJoystickZone(50, 100, "left")).toBe(true);
    expect(inJoystickZone(50, 100, "right")).toBe(true);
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
