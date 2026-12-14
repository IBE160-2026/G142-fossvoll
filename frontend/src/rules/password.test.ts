import { describe, expect, it } from "vitest";
import { validatePassword } from "./password";

describe("validatePassword", () => {
  it("asks for a password when empty", () => {
    expect(validatePassword("")).toBe("missing");
  });
  it("needs at least 8 characters", () => {
    expect(validatePassword("1234567")).toBe("short");
    expect(validatePassword("12345678")).toBe(null);
  });
  it("counts characters, not bytes, for the minimum", () => {
    expect(validatePassword("æøåæøåæø")).toBe(null);
  });
  it("allows at most 72 bytes (bcrypt)", () => {
    expect(validatePassword("a".repeat(72))).toBe(null);
    expect(validatePassword("a".repeat(73))).toBe("long");
    expect(validatePassword("æ".repeat(37))).toBe("long");
  });
  it("never trims: spaces count and are kept", () => {
    expect(validatePassword("        ")).toBe(null);
  });
});
