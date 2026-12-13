import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOOK,
  EYES,
  GENDERS,
  HAIR_COLORS,
  HAIR_SHAPES,
  LEGS,
  SHOES,
  SKINS,
  type BuddyLookData,
} from "@/rules/buddy-look";
import type { ArtPath } from "./ArtPaths";
import {
  BASE_FRAMES,
  composeBuddyFrames,
  FRAME_NAMES,
  HAIR_COLORS_HEX,
  HEAD_OFFSETS,
  LEG_OFFSETS,
  LIMB_FILL,
  overlayPixels,
  SHOE_COLORS,
  SKIN_RAMPS,
  SOCK_BOTTOM_Y,
  SOCK_LEFT_X,
  SOCK_RIGHT_X,
  SOCK_TOP_Y,
  type FrameName,
} from "./buddy-look-art";
import { BUDDY_HEIGHT, BUDDY_WIDTH } from "./buddy-idle";

type Rect = [number, number, number, number];
const rectsOf = (paths: readonly ArtPath[], fill?: string): Rect[] =>
  paths
    .filter((p) => fill === undefined || p.fill === fill)
    .flatMap(({ d }) => [...d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)].map((m) => [+m[1], +m[2], +m[3], +m[4]] as Rect));
const has = (paths: readonly ArtPath[], fill: string, x: number, y: number) =>
  rectsOf(paths, fill).some(([rx, ry, w, h]) => x >= rx && x < rx + w && y >= ry && y < ry + h);

const HEADBAND_HIGHLIGHT = "#A9E6D2";
const SHOE = SHOE_COLORS.korall;
const EVERYTHING_ON: BuddyLookData = {
  gender: "jente",
  skin: "lavendel",
  hairColor: "plomme",
  hairShape: "pigg",
  headband: false,
  eyes: "glad",
  cheeks: false,
  moustache: true,
  glasses: true,
  legs: "sokker",
  shoes: "gull",
};

/** Every look that switches one thing from the default, plus the all-on look. */
const LOOKS: BuddyLookData[] = [
  DEFAULT_LOOK,
  EVERYTHING_ON,
  ...GENDERS.map((gender) => ({ ...DEFAULT_LOOK, gender })),
  ...SKINS.map((skin) => ({ ...DEFAULT_LOOK, skin })),
  ...HAIR_COLORS.map((hairColor) => ({ ...DEFAULT_LOOK, hairColor })),
  ...HAIR_SHAPES.map((hairShape) => ({ ...EVERYTHING_ON, hairShape })),
  ...EYES.map((eyes) => ({ ...EVERYTHING_ON, eyes })),
  ...LEGS.map((legs) => ({ ...DEFAULT_LOOK, legs })),
  ...SHOES.map((shoes) => ({ ...DEFAULT_LOOK, shoes })),
];

describe("the default look", () => {
  it("is today's art, unchanged (the sad frame adds only its eyelids)", () => {
    const { sad, ...frames } = composeBuddyFrames(DEFAULT_LOOK);
    const { sad: baseSad, ...baseFrames } = BASE_FRAMES;
    expect(frames).toEqual(baseFrames);
    expect(sad.slice(0, baseSad.length)).toEqual(baseSad);
    expect(overlayPixels(DEFAULT_LOOK, "sad").map((p) => [p.x, p.y])).toEqual([
      [8, 13],
      [9, 13],
      [14, 13],
      [15, 13],
    ]);
  });
});

describe("palettes", () => {
  const tokens = readFileSync("src/styles/tokens.css", "utf8").toUpperCase();
  const token = (name: string, hex: string) => expect(tokens, name).toContain(`--COLOR-${name.toUpperCase()}: ${hex.toUpperCase()}`);

  it("match the design tokens", () => {
    for (const skin of SKINS) {
      const r = SKIN_RAMPS[skin];
      token(`buddy-skin-${skin}`, r.base);
      token(`buddy-skin-${skin}-highlight`, r.highlight);
      token(`buddy-skin-${skin}-shade`, r.shade);
      token(`buddy-skin-${skin}-limb`, r.limb);
      token(`buddy-skin-${skin}-belly`, r.belly);
      token(`buddy-skin-${skin}-cheek`, r.cheek);
    }
    for (const color of HAIR_COLORS) {
      token(`buddy-hair-${color}`, HAIR_COLORS_HEX[color].base);
      token(`buddy-hair-${color}-highlight`, HAIR_COLORS_HEX[color].highlight);
    }
    token("buddy-shoes", SHOE_COLORS.korall);
  });
});

describe("recoloring", () => {
  it("a skin recolors every skin fill and leaves the outline", () => {
    const frames = composeBuddyFrames({ ...DEFAULT_LOOK, skin: "dyp-brun" });
    for (const name of FRAME_NAMES) {
      const fills = frames[name].map((p) => p.fill);
      expect(fills).toContain(SKIN_RAMPS["dyp-brun"].base);
      expect(fills).not.toContain(SKIN_RAMPS.fersken.base);
      expect(fills).toContain("#3B2A2F");
    }
  });

  it("headband off turns the band into hair; cheeks off into skin", () => {
    const frames = composeBuddyFrames({ ...DEFAULT_LOOK, headband: false, cheeks: false });
    for (const name of FRAME_NAMES) {
      const fills = frames[name].map((p) => p.fill);
      expect(fills).not.toContain("#5FBF9F");
      expect(fills).not.toContain(HEADBAND_HIGHLIGHT);
      expect(fills).not.toContain(SKIN_RAMPS.fersken.cheek);
    }
  });
});

describe("overlays", () => {
  it.each(LOOKS.map((look, i) => [i, look] as const))("look %i stays inside 24 × 32 on every frame, whole pixels", (_, look) => {
    for (const name of FRAME_NAMES) {
      for (const { x, y } of overlayPixels(look, name)) {
        expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThan(BUDDY_WIDTH);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThan(BUDDY_HEIGHT);
      }
      const frame = composeBuddyFrames(look)[name];
      for (const { d } of frame) expect(d.replace(/M\d+ \d+h\d+v\d+h-\d+z/g, "")).toBe("");
    }
  });

  it("the head offset of each frame matches where its head really is", () => {
    const anchor = (name: FrameName) => {
      const [x, y] = rectsOf(BASE_FRAMES[name], HEADBAND_HIGHLIGHT)[0];
      return { x, y };
    };
    const base = anchor("idle0");
    for (const name of FRAME_NAMES) {
      const a = anchor(name);
      expect({ dx: a.x - base.x, dy: a.y - base.y }, name).toEqual(HEAD_OFFSETS[name]);
    }
  });

  it("the eyes sit where the offset puts them (open-eye frames)", () => {
    for (const name of FRAME_NAMES) {
      if (name === "blink") continue;
      const { dx, dy } = HEAD_OFFSETS[name];
      expect(has(BASE_FRAMES[name], "#FFFFFF", 8 + dx, 12 + dy), name).toBe(true);
      expect(has(BASE_FRAMES[name], "#FFFFFF", 14 + dx, 12 + dy), name).toBe(true);
    }
  });

  it("every sock pixel lies on a leg, and the leg's shoe sits right below it", () => {
    const socks = { ...DEFAULT_LOOK, legs: "sokker" } as const;
    for (const name of FRAME_NAMES) {
      const white = overlayPixels(socks, name).filter((p) => p.fill === "#FFFFFF");
      expect(white.length, name).toBeGreaterThanOrEqual(4);
      for (const { x, y } of white) expect(has(BASE_FRAMES[name], LIMB_FILL, x, y), `${name} ${x},${y}`).toBe(true);
      LEG_OFFSETS[name].forEach((leg, i) => {
        const x = i === 0 ? SOCK_LEFT_X : SOCK_RIGHT_X;
        expect(has(BASE_FRAMES[name], SHOE, x, SOCK_BOTTOM_Y + leg.dy + 1), `${name} shoe ${i}`).toBe(true);
        expect(has(BASE_FRAMES[name], LIMB_FILL, x, SOCK_TOP_Y + leg.dy) === leg.tall, `${name} tall ${i}`).toBe(true);
      });
    }
  });

  it("glad eyes cover the default eyes only where they are drawn (never on the blink frame)", () => {
    const glad = { ...DEFAULT_LOOK, eyes: "glad" } as const;
    expect(overlayPixels(glad, "blink")).toHaveLength(0);
    expect(overlayPixels(glad, "idle0").length).toBeGreaterThan(0);
  });

  it("every option changes the picture", () => {
    const base = JSON.stringify(composeBuddyFrames(DEFAULT_LOOK));
    const changed = (look: BuddyLookData) => JSON.stringify(composeBuddyFrames(look)) !== base;
    for (const shape of HAIR_SHAPES.filter((s) => s !== DEFAULT_LOOK.hairShape)) {
      expect(changed({ ...DEFAULT_LOOK, hairShape: shape }), shape).toBe(true);
    }
    expect(changed({ ...DEFAULT_LOOK, eyes: "glad" })).toBe(true);
    expect(changed({ ...DEFAULT_LOOK, moustache: true })).toBe(true);
    expect(changed({ ...DEFAULT_LOOK, glasses: true })).toBe(true);
    expect(changed({ ...DEFAULT_LOOK, legs: "sokker" })).toBe(true);
    expect(changed({ ...DEFAULT_LOOK, shoes: "mynte" })).toBe(true);
    // Gender alone never changes the art: only the order of the hair shapes.
    expect(changed({ ...DEFAULT_LOOK, gender: "jente" })).toBe(false);
  });
});
