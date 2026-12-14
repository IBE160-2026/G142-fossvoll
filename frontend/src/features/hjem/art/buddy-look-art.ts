// Buddy's look as pixel art. The generated frames (default skin and hair) are recolored for
// skin, hair, headband and shoes, and the shapes that need new pixels (hair, eyes, moustache,
// glasses, socks) are small overlays drawn once at idle-frame coordinates and moved per frame
// by an offset table. Pure: no React. Whole art pixels only.
import {
  type BuddyLookData,
  type HairColor,
  type Shoes,
  type Skin,
} from "@/rules/buddy-look";
import type { ArtPath } from "./ArtPaths";
import { BUDDY_CHEER_0, BUDDY_CHEER_1 } from "./buddy-cheer";
import { BUDDY_BLINK, BUDDY_IDLE_0, BUDDY_IDLE_1 } from "./buddy-idle";
import { BUDDY_LIFT_0, BUDDY_LIFT_1 } from "./buddy-lift";
import { BUDDY_SIP_0, BUDDY_SIP_0_PROPS, BUDDY_SIP_1, BUDDY_SIP_1_PROPS } from "./buddy-sip";
import { BUDDY_WALK_0, BUDDY_WALK_1 } from "./buddy-walk";

export const FRAME_NAMES = [
  "idle0",
  "idle1",
  "blink",
  "walk0",
  "walk1",
  "cheer0",
  "cheer1",
  "lift0",
  "lift1",
  "sip0",
  "sip1",
  "sad",
] as const;
export type FrameName = (typeof FRAME_NAMES)[number];
export type BuddyFrames = Record<FrameName, readonly ArtPath[]>;

/** The generated frames, in the default look. */
export const BASE_FRAMES: BuddyFrames = {
  idle0: BUDDY_IDLE_0,
  idle1: BUDDY_IDLE_1,
  blink: BUDDY_BLINK,
  walk0: BUDDY_WALK_0,
  walk1: BUDDY_WALK_1,
  cheer0: BUDDY_CHEER_0,
  cheer1: BUDDY_CHEER_1,
  lift0: BUDDY_LIFT_0,
  lift1: BUDDY_LIFT_1,
  sip0: BUDDY_SIP_0,
  sip1: BUDDY_SIP_1,
  // Sad: the lowered breathe frame (shorter legs, so he sits) with half-closed eyes (overlay).
  sad: BUDDY_IDLE_1,
};

/**
 * Props a frame holds that a look never recolors, drawn after the recolor and the overlays: the
 * mint bottle of the sip (its cap and label share hexes with the headband).
 */
export const FRAME_PROPS: Partial<Record<FrameName, readonly ArtPath[]>> = {
  sip0: BUDDY_SIP_0_PROPS,
  sip1: BUDDY_SIP_1_PROPS,
};

// ---------- Palettes (DESIGN.md, Buddy color tables; tokens.css `--color-buddy-*`) ----------

export const OUTLINE = "#3B2A2F";
const SOCK = "#FFFFFF";

interface SkinRamp {
  highlight: string;
  base: string;
  shade: string;
  limb: string;
  belly: string;
  cheek: string;
}

export const SKIN_RAMPS: Record<Skin, SkinRamp> = {
  fersken: { highlight: "#FFD9BC", base: "#F6B48C", shade: "#DE8F6E", limb: "#EE9C78", belly: "#FFE6CF", cheek: "#FF8FA0" },
  "dyp-brun": { highlight: "#BE8A68", base: "#9A6346", shade: "#76483A", limb: "#875538", belly: "#B07E5A", cheek: "#DB6F7C" },
  lys: { highlight: "#FFF4EA", base: "#FFE0C8", shade: "#EDB898", limb: "#F5C6A6", belly: "#FFF6EE", cheek: "#FF9FAE" },
  gyllen: { highlight: "#F2CC9E", base: "#DDA470", shade: "#B97F4F", limb: "#CC9160", belly: "#F2D3B0", cheek: "#F0857C" },
  lavendel: { highlight: "#F1EBFC", base: "#DCD0F5", shade: "#B9A3E6", limb: "#C9B8EE", belly: "#F4EFFC", cheek: "#FF9FB8" },
};

export const HAIR_COLORS_HEX: Record<HairColor, { base: string; highlight: string }> = {
  brun: { base: "#8A5A44", highlight: "#BB835C" },
  svart: { base: "#4E3A44", highlight: "#77596A" },
  blond: { base: "#E9B44C", highlight: "#FFE79A" },
  plomme: { base: "#7A5A9E", highlight: "#A98DD0" },
};

/** Korall is the DESIGN.md shoe; Mynte and Gull reuse the headband mint and the XP gold. */
export const SHOE_COLORS: Record<Shoes, string> = { korall: "#F07E62", mynte: "#5FBF9F", gull: "#F6C13C" };

/** The default fills the generated frames are drawn in (the keys of every recolor). */
const DEFAULT_FILL = {
  skinHighlight: SKIN_RAMPS.fersken.highlight,
  skinBase: SKIN_RAMPS.fersken.base,
  skinShade: SKIN_RAMPS.fersken.shade,
  skinLimb: SKIN_RAMPS.fersken.limb,
  skinBelly: SKIN_RAMPS.fersken.belly,
  skinCheek: SKIN_RAMPS.fersken.cheek,
  hair: HAIR_COLORS_HEX.brun.base,
  hairHighlight: HAIR_COLORS_HEX.brun.highlight,
  headband: "#5FBF9F",
  headbandHighlight: "#A9E6D2",
  headbandKnot: "#3F9A80",
  shoes: SHOE_COLORS.korall,
} as const;

/** Every fill the recolor replaces. */
export const LIMB_FILL = DEFAULT_FILL.skinLimb;

/** Default fill → the look's fill (skin, hair, headband, shoes); the How-To art uses it too. */
export function recolorMap(look: BuddyLookData): Map<string, string> {
  const skin = SKIN_RAMPS[look.skin];
  const hair = HAIR_COLORS_HEX[look.hairColor];
  const map = new Map<string, string>([
    [DEFAULT_FILL.skinHighlight, skin.highlight],
    [DEFAULT_FILL.skinBase, skin.base],
    [DEFAULT_FILL.skinShade, skin.shade],
    [DEFAULT_FILL.skinLimb, skin.limb],
    [DEFAULT_FILL.skinBelly, skin.belly],
    [DEFAULT_FILL.skinCheek, look.cheeks ? skin.cheek : skin.base],
    [DEFAULT_FILL.hair, hair.base],
    [DEFAULT_FILL.hairHighlight, hair.highlight],
    [DEFAULT_FILL.headband, look.headband ? DEFAULT_FILL.headband : hair.base],
    [DEFAULT_FILL.headbandHighlight, look.headband ? DEFAULT_FILL.headbandHighlight : hair.highlight],
    [DEFAULT_FILL.headbandKnot, look.headband ? DEFAULT_FILL.headbandKnot : hair.base],
    [DEFAULT_FILL.shoes, SHOE_COLORS[look.shoes]],
  ]);
  return map;
}

// ---------- Overlays, drawn at idle-frame (BUDDY_IDLE_0) coordinates ----------

/** A run of pixels: row, first column, one character per pixel (space = nothing). */
export type OverlayRun = readonly [y: number, x: number, chars: string];

/**
 * Characters: o outline, h hair, l hair highlight, s skin (covers art underneath), w sock.
 */
export const HAIR_OVERLAYS: Record<string, readonly OverlayRun[]> = {
  kort: [],
  pigg: [
    [3, 9, "o"],
    [3, 11, "o"],
    [4, 8, "ohoho"],
    [5, 8, "ohhhh"],
  ],
  sidekam: [
    [9, 6, "llhhh"],
    [10, 6, "hhho"],
    [11, 6, "hho"],
  ],
  bob: [
    [10, 5, "hh"],
    [11, 5, "hh"],
    [12, 5, "hh"],
    [13, 5, "hh"],
    [14, 5, "o"],
    [10, 17, "hh"],
    [11, 17, "hh"],
    [12, 17, "hh"],
    [13, 17, "hh"],
    [14, 18, "o"],
  ],
  knute: [
    [3, 7, "oo"],
    [4, 6, "olho"],
    [5, 6, "ohh"],
  ],
  lang: [
    [10, 5, "hh"],
    [11, 5, "hh"],
    [12, 5, "hh"],
    [13, 5, "hh"],
    [14, 5, "h"],
    [15, 5, "h"],
    [10, 17, "hh"],
    [11, 17, "hh"],
    [12, 17, "hh"],
    [13, 17, "hh"],
    [14, 18, "h"],
    [15, 18, "h"],
  ],
};

/** The second eye style: happy arcs over covered default eyes. Not drawn on the blink frame. */
export const GLAD_EYES: readonly OverlayRun[] = [
  [12, 8, "ss"],
  [13, 8, "ss"],
  [12, 14, "ss"],
  [13, 14, "ss"],
  [12, 9, "o"],
  [13, 8, "o"],
  [13, 10, "o"],
  [12, 15, "o"],
  [13, 14, "o"],
  [13, 16, "o"],
];

/** The sad frame's half-closed eyes: an eyelid line over the top row of each eye. */
export const SAD_LIDS: readonly OverlayRun[] = [
  [12, 8, "oo"],
  [12, 14, "oo"],
];

export const MOUSTACHE: readonly OverlayRun[] = [[13, 10, "hhhh"]];

export const GLASSES: readonly OverlayRun[] = [
  [11, 7, "oooo"],
  [12, 7, "o"],
  [12, 10, "o"],
  [13, 7, "o"],
  [13, 10, "o"],
  [14, 7, "oooo"],
  [11, 13, "oooo"],
  [12, 13, "o"],
  [12, 16, "o"],
  [13, 13, "o"],
  [13, 16, "o"],
  [14, 13, "oooo"],
  [12, 11, "oo"],
];

/** Socks: one row of each leg's bottom (and the row above where the leg is two rows tall). */
export const SOCK_LEFT_X = 8;
export const SOCK_RIGHT_X = 14;
export const SOCK_BOTTOM_Y = 26;
export const SOCK_TOP_Y = 25;

// ---------- Per-frame offsets (dx, dy against the idle frame) ----------

export interface Offset {
  dx: number;
  dy: number;
}

/** Where each frame's head sits against `idle0`. Hair, eyes, moustache and glasses follow it. */
export const HEAD_OFFSETS: Record<FrameName, Offset> = {
  idle0: { dx: 0, dy: 0 },
  idle1: { dx: 0, dy: 1 },
  blink: { dx: 0, dy: 0 },
  walk0: { dx: 0, dy: 0 },
  walk1: { dx: 0, dy: 0 },
  cheer0: { dx: 0, dy: 0 },
  cheer1: { dx: 0, dy: -2 },
  lift0: { dx: 0, dy: 0 },
  lift1: { dx: 0, dy: 0 },
  sip0: { dx: 0, dy: 0 },
  sip1: { dx: 0, dy: 0 },
  sad: { dx: 0, dy: 1 },
};

/** Frames that draw open eyes (the blink frame and the drinking sip frame keep their closed ones). */
export const OPEN_EYE_FRAMES: readonly FrameName[] = [
  "idle0",
  "idle1",
  "walk0",
  "walk1",
  "cheer0",
  "cheer1",
  "lift0",
  "lift1",
  "sip0",
];

export interface LegOffset {
  /** Rows the leg's shoe sits from the idle shoe row. */
  dy: number;
  /** The leg shows two rows above the shoe (else one). */
  tall: boolean;
}

/** [left, right] leg of each frame. */
export const LEG_OFFSETS: Record<FrameName, readonly [LegOffset, LegOffset]> = {
  idle0: [
    { dy: 0, tall: true },
    { dy: 0, tall: true },
  ],
  idle1: [
    { dy: 0, tall: false },
    { dy: 0, tall: false },
  ],
  blink: [
    { dy: 0, tall: true },
    { dy: 0, tall: true },
  ],
  walk0: [
    { dy: -1, tall: false },
    { dy: 0, tall: true },
  ],
  walk1: [
    { dy: 0, tall: true },
    { dy: -1, tall: false },
  ],
  cheer0: [
    { dy: 0, tall: true },
    { dy: 0, tall: true },
  ],
  cheer1: [
    { dy: -2, tall: true },
    { dy: -2, tall: true },
  ],
  lift0: [
    { dy: 0, tall: true },
    { dy: 0, tall: true },
  ],
  lift1: [
    { dy: 0, tall: true },
    { dy: 0, tall: true },
  ],
  sip0: [
    { dy: 0, tall: true },
    { dy: 0, tall: true },
  ],
  sip1: [
    { dy: 0, tall: true },
    { dy: 0, tall: true },
  ],
  sad: [
    { dy: 0, tall: false },
    { dy: 0, tall: false },
  ],
};

// ---------- Compose ----------

export interface Pixel {
  x: number;
  y: number;
  fill: string;
}

function runsToPixels(runs: readonly OverlayRun[], colors: Record<string, string>, dx: number, dy: number): Pixel[] {
  const pixels: Pixel[] = [];
  for (const [y, x0, chars] of runs) {
    for (let i = 0; i < chars.length; i++) {
      const fill = colors[chars[i]];
      if (fill) pixels.push({ x: x0 + i + dx, y: y + dy, fill });
    }
  }
  return pixels;
}

/** One path per colour, each a set of 1-row rectangles, in the frames' own path format. */
export function pixelsToPaths(pixels: readonly Pixel[]): ArtPath[] {
  const byFill = new Map<string, Pixel[]>();
  for (const p of pixels) byFill.set(p.fill, [...(byFill.get(p.fill) ?? []), p]);
  return [...byFill].map(([fill, list]) => {
    const sorted = [...list].sort((a, b) => a.y - b.y || a.x - b.x);
    let d = "";
    for (let i = 0; i < sorted.length; ) {
      let j = i + 1;
      while (j < sorted.length && sorted[j].y === sorted[i].y && sorted[j].x === sorted[j - 1].x + 1) j++;
      d += `M${sorted[i].x} ${sorted[i].y}h${j - i}v1h-${j - i}z`;
      i = j;
    }
    return { fill, d };
  });
}

/** The overlay pixels of a look on one frame, in draw order (later covers earlier). */
export function overlayPixels(look: BuddyLookData, frame: FrameName): Pixel[] {
  const hair = HAIR_COLORS_HEX[look.hairColor];
  const skin = SKIN_RAMPS[look.skin];
  const colors = { o: OUTLINE, h: hair.base, l: hair.highlight, s: skin.base, w: SOCK };
  const { dx, dy } = HEAD_OFFSETS[frame];
  const pixels: Pixel[] = [];
  const head = (runs: readonly OverlayRun[]) => pixels.push(...runsToPixels(runs, colors, dx, dy));

  head(HAIR_OVERLAYS[look.hairShape]);
  if (look.eyes === "glad" && OPEN_EYE_FRAMES.includes(frame)) head(GLAD_EYES);
  if (frame === "sad") head(SAD_LIDS);
  if (look.moustache) head(MOUSTACHE);
  if (look.glasses) head(GLASSES);
  if (look.legs === "sokker") {
    const [left, right] = LEG_OFFSETS[frame];
    for (const [leg, x] of [
      [left, SOCK_LEFT_X],
      [right, SOCK_RIGHT_X],
    ] as const) {
      const runs: OverlayRun[] = [[SOCK_BOTTOM_Y, x, "ww"]];
      if (leg.tall) runs.push([SOCK_TOP_Y, x, "ww"]);
      pixels.push(...runsToPixels(runs, colors, 0, leg.dy));
    }
  }
  return pixels;
}

/**
 * Every frame in a look: the generated frames recolored (skin, hair, headband, cheeks,
 * shoes) with the look's overlays on top, then the frame's props (the sip's bottle) which are
 * never recolored. The default look returns the frames unchanged.
 */
export function composeBuddyFrames(look: BuddyLookData, frames: BuddyFrames = BASE_FRAMES): BuddyFrames {
  const map = recolorMap(look);
  const out = {} as Record<FrameName, readonly ArtPath[]>;
  for (const name of FRAME_NAMES) {
    const recolored = frames[name].map(({ fill, d }) => ({ fill: map.get(fill) ?? fill, d }));
    out[name] = [...recolored, ...pixelsToPaths(overlayPixels(look, name)), ...(FRAME_PROPS[name] ?? [])];
  }
  return out;
}
