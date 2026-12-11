import { describe, expect, it } from "vitest";
import type { ArtPath } from "./ArtPaths";
import { BUDDY_CHEER_0, BUDDY_CHEER_1 } from "./buddy-cheer";
import { BUDDY_BLINK, BUDDY_HEIGHT, BUDDY_IDLE_0, BUDDY_IDLE_1, BUDDY_WIDTH } from "./buddy-idle";
import { BUDDY_WALK_0, BUDDY_WALK_1 } from "./buddy-walk";

/** Every run-length rectangle of a piece of art: [x, y, width, height]. */
function rects(paths: readonly ArtPath[]): [number, number, number, number][] {
  return paths.flatMap(({ d }) =>
    [...d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)].map((m) => [+m[1], +m[2], +m[3], +m[4]] as [number, number, number, number]),
  );
}

const FRAMES = { BUDDY_IDLE_0, BUDDY_IDLE_1, BUDDY_BLINK, BUDDY_WALK_0, BUDDY_WALK_1, BUDDY_CHEER_0, BUDDY_CHEER_1 };

describe("Buddy art", () => {
  it.each(Object.entries(FRAMES))("%s stays inside 24 × 32 art px and spans most of it", (_, frame) => {
    const all = rects(frame);
    expect(all.length).toBeGreaterThan(0);
    // Path data is nothing but these rectangles.
    for (const { d } of frame) expect(d.replace(/M\d+ \d+h\d+v\d+h-\d+z/g, "")).toBe("");
    const left = Math.min(...all.map(([x]) => x));
    const top = Math.min(...all.map(([, y]) => y));
    const right = Math.max(...all.map(([x, , w]) => x + w));
    const bottom = Math.max(...all.map(([, y, , h]) => y + h));
    // Inside the 24 × 32 frame…
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(BUDDY_WIDTH);
    expect(bottom).toBeLessThanOrEqual(BUDDY_HEIGHT);
    // …and drawn across most of it (not a smaller sprite in a corner).
    expect(right - left).toBeGreaterThan(BUDDY_WIDTH - 6);
    expect(bottom - top).toBeGreaterThan(BUDDY_HEIGHT - 6);
  });

  it("the walk frames use the idle palette (default skin and hair), each colour once", () => {
    const palette = BUDDY_IDLE_0.map((p) => p.fill);
    expect(new Set(palette).size).toBe(palette.length);
    for (const frame of [BUDDY_WALK_0, BUDDY_WALK_1]) {
      const fills = frame.map((p) => p.fill);
      expect(new Set(fills).size).toBe(fills.length);
      expect(fills).toEqual(palette);
    }
  });

  it("the two walk frames differ (a real step)", () => {
    expect(BUDDY_WALK_0).not.toEqual(BUDDY_WALK_1);
  });

  it("the cheer frames use the idle palette plus the open mouth, each colour once", () => {
    const palette = [...BUDDY_IDLE_0.map((p) => p.fill), "#D9566A"];
    for (const frame of [BUDDY_CHEER_0, BUDDY_CHEER_1]) {
      expect(frame.map((p) => p.fill)).toEqual(palette);
    }
    expect(BUDDY_CHEER_0).not.toEqual(BUDDY_CHEER_1);
  });
});
