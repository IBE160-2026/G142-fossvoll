import { describe, expect, it } from "vitest";
import { content } from "@/content";
import { DEFAULT_LOOK } from "@/rules/buddy-look";
import { ART_HEIGHT, ART_WIDTH, ROLE_FILL } from "./canvas";
import { HOW_TO_ART } from "./exercises";
import { HOW_TO_ANIMATION_IDS, howToFrames } from "./index";
import { rotateLeft } from "./parts";

describe("How-To art", () => {
  it("has an animation for each of the six launch Exercises' How-To entries", () => {
    expect(HOW_TO_ANIMATION_IDS.sort()).toEqual(content.howTo.map((h) => h.animationId).sort());
  });

  it.each(Object.entries(HOW_TO_ART))("%s: two different 40 × 32 frames, with Buddy (outline, skin, headband) in each", (_, frames) => {
    expect(frames).toHaveLength(2);
    for (const frame of frames) {
      const rows = frame.rows();
      expect(rows).toHaveLength(ART_HEIGHT);
      for (const row of rows) expect(row).toHaveLength(ART_WIDTH);
      const used = new Set(rows.join(""));
      for (const role of ["o", "s", "m", "f"]) expect(used, role).toContain(role);
      // Drawn across most of the frame, not a tiny sprite in a corner.
      expect(frame.pixels().length).toBeGreaterThan(200);
    }
    expect(frames[0].rows()).not.toEqual(frames[1].rows());
  });

  it("only uses palette roles", () => {
    for (const frames of Object.values(HOW_TO_ART)) {
      for (const frame of frames) for (const p of frame.pixels()) expect(Object.values(ROLE_FILL)).toContain(p.fill);
    }
  });

  it("recolors Buddy to the User's look and leaves the equipment as it is", () => {
    const id = HOW_TO_ANIMATION_IDS[0]!;
    const base = howToFrames(id, DEFAULT_LOOK)!;
    const lavender = howToFrames(id, { ...DEFAULT_LOOK, skin: "lavendel", shoes: "mynte" })!;
    const fills = (f: typeof base) => new Set(f.flatMap((paths) => paths.map((p) => p.fill)));
    expect(fills(lavender)).toContain("#DCD0F5");
    expect(fills(lavender)).not.toContain(ROLE_FILL.s);
    expect(fills(lavender)).toContain(ROLE_FILL.p);
    expect(fills(base)).toContain(ROLE_FILL.s);
    expect(howToFrames("how-to.unknown", DEFAULT_LOOK)).toBeUndefined();
  });

  it("rotateLeft turns a right-facing part to face up", () => {
    expect(rotateLeft(["ab", "cd"])).toEqual(["bd", "ac"]);
  });
});
