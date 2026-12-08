import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DESIGN_MD, TOKENS_CSS, generateTokens } from "../../scripts/generate-tokens.mjs";

describe("tokens.css", () => {
  const committed = readFileSync(TOKENS_CSS, "utf8");

  it("matches a fresh generation from DESIGN.md (run `npm run tokens` if this fails)", () => {
    expect(generateTokens(readFileSync(DESIGN_MD, "utf8"))).toBe(committed);
  });

  it("carries the wall colour and the hit-area minimum", () => {
    expect(committed).toContain("--color-surface-wall: #C4734A;");
    expect(committed).toContain("--spacing-hit-min: 44px;");
  });
});
