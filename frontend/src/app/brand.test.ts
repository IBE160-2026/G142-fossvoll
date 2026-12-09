import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_COLORS } from "./brand";
import manifest from "./manifest";

const tokensCss = readFileSync(path.resolve(import.meta.dirname, "../styles/tokens.css"), "utf8");
const token = (name: string) => new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6});`).exec(tokensCss)?.[1];

describe("brand colours", () => {
  it("match the design tokens", () => {
    expect(BRAND_COLORS).toEqual({
      bar: token("bar"),
      surfaceWall: token("surface-wall"),
      onBar: token("on-bar"),
      outline: token("outline"),
    });
  });
});

describe("web manifest", () => {
  const m = manifest();

  it("is standalone, bokmål and does not lock orientation", () => {
    expect(m).toMatchObject({ display: "standalone", lang: "nb", start_url: "/" });
    expect(m).not.toHaveProperty("orientation");
  });

  it("uses the bar token as theme colour and the wall as background", () => {
    expect(m.theme_color).toBe(BRAND_COLORS.bar);
    expect(m.background_color).toBe(BRAND_COLORS.surfaceWall);
  });

  it("lists 192 px, 512 px and maskable 512 px icons that exist in public/", () => {
    expect(m.icons?.map((i) => [i.sizes, i.purpose])).toEqual([
      ["192x192", "any"],
      ["512x512", "any"],
      ["512x512", "maskable"],
    ]);
    for (const icon of m.icons ?? []) {
      expect(() => readFileSync(path.resolve(import.meta.dirname, "../../public", `.${icon.src}`))).not.toThrow();
    }
  });
});
