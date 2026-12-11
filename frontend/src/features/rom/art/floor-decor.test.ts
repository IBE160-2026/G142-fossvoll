import { describe, expect, it } from "vitest";
import { decorSeed, gridSprite, MAT, PLANT, scatterDecor } from "./floor-decor";

const OPTIONS = {
  width: 328,
  floorTop: 60,
  floorBottom: 240,
  keepOut: [{ left: 60, top: 0, right: 110, bottom: 100 }],
  lanes: [{ from: { x: 16, y: 26 }, to: { x: 288, y: 26 } }],
  buddy: { width: 24, height: 32 },
  seed: decorSeed("workout.full-body-a"),
};

const box = (i: { sprite: { width: number; height: number }; x: number; feet: number }) => ({
  left: i.x,
  right: i.x + i.sprite.width,
  top: i.feet - i.sprite.height,
  bottom: i.feet,
});
const overlaps = (a: ReturnType<typeof box>, b: { left: number; right: number; top: number; bottom: number }) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

describe("gridSprite", () => {
  it("draws each row's runs as rects per colour; rows must match in width", () => {
    const sprite = gridSprite(["i.i", "iii"]);
    expect([sprite.width, sprite.height]).toEqual([3, 2]);
    expect(sprite.paths).toEqual([{ fill: "#2B1C17", d: "M0 0h1v1h-1zM2 0h1v1h-1zM0 1h3v1h-3z" }]);
    expect(() => gridSprite(["ii", "i"])).toThrow("wide");
    expect(() => gridSprite(["?"])).toThrow("colour");
  });

  it("builds the props at their art sizes", () => {
    expect([MAT.width, MAT.height]).toEqual([28, 7]);
    expect([PLANT.width, PLANT.height]).toEqual([13, 20]);
  });
});

describe("scatterDecor", () => {
  const items = scatterDecor(OPTIONS);

  it("places props on the floor, inside the room, none on a keep-out box or another prop", () => {
    expect(items.length).toBeGreaterThanOrEqual(8);
    for (const [i, item] of items.entries()) {
      const b = box(item);
      expect(b.left).toBeGreaterThanOrEqual(0);
      expect(b.right).toBeLessThanOrEqual(OPTIONS.width);
      expect(item.feet).toBeGreaterThanOrEqual(OPTIONS.floorTop);
      expect(item.feet).toBeLessThanOrEqual(OPTIONS.floorBottom);
      expect(OPTIONS.keepOut.some((k) => overlaps(b, k))).toBe(false);
      for (const other of items.slice(i + 1)) expect(overlaps(b, box(other))).toBe(false);
    }
  });

  it("keeps clear of Buddy's walking line", () => {
    // The line runs along y 26–58 (his body): no prop reaches into that band.
    for (const item of items) expect(box(item).top).toBeGreaterThan(58);
  });

  it("is the same for the same seed, different for another, and drawn top to bottom", () => {
    expect(scatterDecor(OPTIONS)).toEqual(items);
    expect(scatterDecor({ ...OPTIONS, seed: decorSeed("workout.full-body-b") })).not.toEqual(items);
    const feet = items.map((i) => i.feet);
    expect(feet).toEqual([...feet].sort((a, b) => a - b));
  });
});
