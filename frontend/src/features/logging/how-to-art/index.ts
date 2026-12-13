// The How-To art as SVG paths, in the default look or recolored to the User's Buddy.
import type { ArtPath } from "@/features/hjem/art/ArtPaths";
import { pixelsToPaths, recolorMap } from "@/features/hjem/art/buddy-look-art";
import type { BuddyLookData } from "@/rules/buddy-look";
import { HOW_TO_ART } from "./exercises";

export { ART_HEIGHT, ART_WIDTH } from "./canvas";

/** Each animation's frames as paths (default look), drawn once when the module loads. */
const BASE: Record<string, readonly (readonly ArtPath[])[]> = Object.fromEntries(
  Object.entries(HOW_TO_ART).map(([id, frames]) => [id, frames.map((f) => pixelsToPaths(f.pixels()))]),
);

/** The animation ids that have art. */
export const HOW_TO_ANIMATION_IDS = Object.keys(BASE);

/** An animation's frames in a Buddy look, or `undefined` for an unknown id. */
export function howToFrames(animationId: string, look: BuddyLookData): readonly (readonly ArtPath[])[] | undefined {
  const frames = BASE[animationId];
  if (!frames) return undefined;
  const map = recolorMap(look);
  return frames.map((paths) => paths.map(({ fill, d }) => ({ fill: map.get(fill) ?? fill, d })));
}
