import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COLORS, HOUSE, ICONS, ICONS_DIR, generateIcons } from "../../scripts/generate-icons.mjs";
import { BRAND_COLORS } from "./brand";

const iconsTsx = readFileSync(path.resolve(import.meta.dirname, "../features/kit/icons.tsx"), "utf8");

/** The HomeIcon path from icons.tsx as rows of "#" and ".". */
function homeIconRows(): string[] {
  const match = /export const HomeIcon = pixelIcon\(\s*(\d+),\s*(\d+),\s*"([^"]+)"/.exec(iconsTsx);
  if (!match) throw new Error("HomeIcon not found");
  const [w, h] = [Number(match[1]), Number(match[2])];
  const grid = Array.from({ length: h }, () => Array<string>(w).fill("."));
  for (const [, x, y, len] of match[3].matchAll(/M(\d+) (\d+)h(\d+)/g)) {
    for (let i = 0; i < Number(len); i++) grid[Number(y)][Number(x) + i] = "#";
  }
  return grid.map((row) => row.join(""));
}

describe("app icons", () => {
  it("draw the Tab bar's pixel house in the brand colours", () => {
    expect(HOUSE).toEqual(homeIconRows());
    expect(COLORS).toEqual({ bar: BRAND_COLORS.bar, onBar: BRAND_COLORS.onBar, outline: BRAND_COLORS.outline });
  });

  it("are committed and up to date (npm run icons)", () => {
    expect(ICONS.map((i: { file: string; size: number }) => [i.file, i.size])).toEqual([
      ["icon-192.png", 192],
      ["icon-512.png", 512],
      ["icon-maskable-512.png", 512],
      ["apple-touch-icon.png", 180],
    ]);
    for (const { file, png } of generateIcons() as { file: string; png: Buffer }[]) {
      expect(readFileSync(path.join(ICONS_DIR, file)).equals(png), file).toBe(true);
    }
  });
});
