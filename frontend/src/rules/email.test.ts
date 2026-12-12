import { describe, expect, it } from "vitest";
import { cleanEmail, validateEmail } from "./email";

describe("validateEmail", () => {
  it.each(["", "   "])("%j is missing", (text) => {
    expect(validateEmail(text)).toBe("missing");
  });
  it.each(["john", "john@", "@example.no", "john@example", "john@@example.no", "jo hn@example.no", "john@example..no"])(
    "%j is invalid",
    (text) => {
      expect(validateEmail(text)).toBe("invalid");
    },
  );
  it.each(["john@example.no", "john.o+gym@mail.example.co.uk", "  john@example.no \n"])("%j is valid", (text) => {
    expect(validateEmail(text)).toBeNull();
  });
  it("trims pasted spaces", () => {
    expect(cleanEmail("  john@example.no ")).toBe("john@example.no");
  });
});
