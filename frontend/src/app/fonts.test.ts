import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { openSync } from "fontkit";
import { describe, expect, it } from "vitest";

// Read the constants without importing fonts.ts, which side-effect imports the CSS.
const source = readFileSync(path.join(import.meta.dirname, "fonts.ts"), "utf8");
const stylesheet = /PIXEL_FONT_STYLESHEET = "([^"]+)"/.exec(source)![1];
const family = /PIXEL_FONT_FAMILY = "([^"]+)"/.exec(source)![1];

describe("Pixelify Sans", () => {
  const require = createRequire(import.meta.url);
  const cssPath = require.resolve(stylesheet);
  const css = readFileSync(cssPath, "utf8");

  it("is the stylesheet fonts.ts imports", () => {
    expect(source).toContain(`import "${stylesheet}";`);
    expect(css).toContain(`font-family: '${family}'`);
  });

  it("ships a woff2 with glyphs for æ ø å Æ Ø Å", () => {
    const woff2 = /url\(([^)]+\.woff2)\)/.exec(css)![1];
    const font = openSync(path.resolve(path.dirname(cssPath), woff2));
    expect(font.familyName).toBe(family);
    for (const letter of "æøåÆØÅ") {
      expect(font.hasGlyphForCodePoint(letter.codePointAt(0)!), letter).toBe(true);
    }
  });
});
