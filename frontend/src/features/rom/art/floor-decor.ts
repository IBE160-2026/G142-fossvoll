// Floor decoration for the Gym Room: small props on the floor in front of the stations, in
// the room's Kanelhøst palette. Drawn from character grids (one char per art pixel, "." is
// transparent) so they stay easy to read and edit. Decorative only.
import type { ArtPath } from "@/features/hjem/art/ArtPaths";
import type { Sprite } from "./sprite";

/** Grid chars → fills (the station sprites' palette). */
const PALETTE: Readonly<Record<string, string>> = {
  i: "#2B1C17", // ink outline
  T: "#4F9790", // teal
  D: "#36806F", // dark teal
  m: "#8CC5BE", // mint
  C: "#E2553C", // coral
  c: "#F59C84", // light coral
  R: "#B33B27", // dark coral
  Y: "#F6C13C", // mustard
  y: "#C88E17", // dark mustard
  w: "#F0CFA3", // cream
  S: "#C9BEB0", // steel
  L: "#36806F", // leaf
  l: "#8CC5BE", // light leaf
  g: "#4F9790", // stem
};

/** A sprite from equal-length rows of palette chars; one rect path per fill. */
export function gridSprite(rows: readonly string[]): Sprite {
  const width = rows[0]?.length ?? 0;
  const byFill = new Map<string, string>();
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Decor row ${y} is ${row.length} wide, not ${width}`);
    for (let x = 0; x < row.length; ) {
      const char = row[x];
      let run = 1;
      while (row[x + run] === char) run++;
      if (char !== ".") {
        const fill = PALETTE[char];
        if (!fill) throw new Error(`Decor char "${char}" has no colour`);
        byFill.set(fill, (byFill.get(fill) ?? "") + `M${x} ${y}h${run}v1h-${run}z`);
      }
      x += run;
    }
  });
  const paths: ArtPath[] = [...byFill].map(([fill, d]) => ({ fill, d }));
  return { width, height: rows.length, paths };
}

/** A rolled-out exercise mat. */
export const MAT = gridSprite([
  ".iiiiiiiiiiiiiiiiiiiiiiiiii.",
  "iTTTTTTTTTTTTTTTTTTTTTTTTTTi",
  "iTmTTTTTTTTTTTTTTTTTTTTTTmTi",
  "iTTTTTTTTTTTTTTTTTTTTTTTTTTi",
  "iTmTTTTTTTTTTTTTTTTTTTTTTmTi",
  "iDDDDDDDDDDDDDDDDDDDDDDDDDDi",
  ".iiiiiiiiiiiiiiiiiiiiiiiiii.",
]);

/** A potted plant. */
export const PLANT = gridSprite([
  "......i......",
  ".i...iLi...i.",
  "iLi.iLlLi.iLi",
  "iLLiLLlLLiLLi",
  ".iLLgLlLgLLi.",
  "..iLLgLgLLi..",
  ".iLLLgggLLLi.",
  "iLlLLLgLLLlLi",
  ".iiLLLgLLLii.",
  "...iiLgLii...",
  ".....igi.....",
  "..iiiiiiiii..",
  "..iRRRRRRRi..",
  "...iCCCCCi...",
  "...iCcCCCi...",
  "...iCcCCCi...",
  "...iCCCCCi...",
  "...iCCCCRi...",
  "....iRRRi....",
  "....iiiii....",
]);

/** A kettlebell. */
export const KETTLEBELL = gridSprite([
  "..iiiii..",
  ".i.....i.",
  ".i.....i.",
  "..iiiii..",
  ".iCCCCCi.",
  "iCcCCCCCi",
  "iCcCCCCCi",
  "iCCCCCCRi",
  ".iRRRRRi.",
  "..iiiii..",
]);

/** A dumbbell lying on the floor. */
export const FLOOR_DUMBBELL = gridSprite([
  ".ii......ii.",
  "iDDiiiiiiDDi",
  "iDDSSSSSSDDi",
  "iDDiiiiiiDDi",
  ".ii......ii.",
]);

/** A medicine ball. */
export const MEDICINE_BALL = gridSprite([
  "..iiiii..",
  ".iYYYYYi.",
  "iYwYYYYYi",
  "iYYYYYYYi",
  "iiiiiiiii",
  "iYYYYYYyi",
  "iYYYYYyyi",
  ".iyyyyyi.",
  "..iiiii..",
]);

/** One prop on the floor: its sprite, its left edge (art px) and where its bottom row stands. */
export interface DecorItem {
  sprite: Sprite;
  x: number;
  feet: number;
}

/** A box in art px that props keep out of. */
export interface DecorBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A straight line Buddy walks along (his top-left, art px), which props keep clear of. */
export interface DecorLane {
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/** The props to scatter, in the order they are tried. */
const PROPS: readonly Sprite[] = [MAT, PLANT, KETTLEBELL, FLOOR_DUMBBELL, MEDICINE_BALL];

/** A small seeded random number generator (mulberry32): the same seed, the same room. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A string's seed (FNV-1a). */
export function decorSeed(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

const overlaps = (a: DecorBox, b: DecorBox) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** The distance from point p to the segment from a to b. */
function distanceToSegment(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

interface ScatterOptions {
  /** The room's width in art px. */
  width: number;
  /** The rows props' bottoms may stand on, in art rows. */
  floorTop: number;
  floorBottom: number;
  /** Boxes to keep out of (machines, tags, the door, the Garderobe). */
  keepOut: readonly DecorBox[];
  /** Buddy's walking lines, in his top-left art px, and his size. */
  lanes: readonly DecorLane[];
  buddy: { width: number; height: number };
  seed: number;
}

/**
 * Props scattered on the floor at seeded-random spots: none on a machine, a tag, the door,
 * the Garderobe, Buddy's walking lines or another prop. One per 22 art px strip of room,
 * at a random spot in it, so they spread out.
 */
export function scatterDecor({ width, floorTop, floorBottom, keepOut, lanes, buddy, seed }: ScatterOptions): DecorItem[] {
  const next = random(seed);
  // One prop per strip of the room, at a random spot in its strip: random, but spread out.
  const strips = Math.max(3, Math.round(width / 22));
  const strip = width / strips;
  // Each kind in turn, in a seeded order, so no kind crowds the floor.
  const order = [...PROPS].sort(() => next() - 0.5);
  const placed: { item: DecorItem; box: DecorBox }[] = [];
  for (let s = 0; s < strips; s++) {
    const sprite = order[s % order.length];
    for (let attempt = 0; attempt < 40; attempt++) {
      const x = Math.round(Math.min(width - sprite.width - 4, Math.max(4, s * strip + next() * strip - sprite.width / 2)));
      const feet = Math.round(floorTop + next() * (floorBottom - floorTop));
      const box = { left: x, top: feet - sprite.height, right: x + sprite.width, bottom: feet };
      const padded = { left: box.left - 6, top: box.top - 6, right: box.right + 6, bottom: box.bottom + 6 };
      if (keepOut.some((k) => overlaps(padded, k))) continue;
      if (placed.some((p) => overlaps(padded, p.box))) continue;
      // Clear of Buddy's body along each line he walks (his centre within reach of the prop).
      const centre = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
      const reach = (buddy.width + Math.max(sprite.width, sprite.height)) / 2 + 4;
      const lane = (p: { x: number; y: number }) => ({ x: p.x + buddy.width / 2, y: p.y + buddy.height / 2 });
      if (lanes.some((l) => distanceToSegment(centre, lane(l.from), lane(l.to)) < reach)) continue;
      placed.push({ item: { sprite, x, feet }, box });
      break;
    }
  }
  // Drawn top to bottom, so a lower prop stands in front.
  return placed.map((p) => p.item).sort((a, b) => a.feet - b.feet);
}
