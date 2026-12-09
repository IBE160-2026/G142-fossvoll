import { GENERIC_SPRITE_ID } from "@/content";
import type { ArtPath } from "@/features/hjem/art/ArtPaths";
import {
  BARBELL_BENCH,
  CABLE_MACHINE,
  DUMBBELL_RACK,
  GENERIC_MACHINE,
  LAT_PULLDOWN_MACHINE,
  SQUAT_RACK,
} from "./station-sprites";

/** One piece of room art: its size in art pixels and its paths. */
export interface Sprite {
  width: number;
  height: number;
  paths: readonly ArtPath[];
}

/** Station art by the content sprite id (`content/equipment.nb.json`). */
const STATION_SPRITES: Readonly<Record<string, Sprite>> = {
  "sprite.barbell-bench": BARBELL_BENCH,
  "sprite.squat-rack": SQUAT_RACK,
  "sprite.dumbbell-rack": DUMBBELL_RACK,
  "sprite.lat-pulldown-machine": LAT_PULLDOWN_MACHINE,
  "sprite.cable-machine": CABLE_MACHINE,
  [GENERIC_SPRITE_ID]: GENERIC_MACHINE,
};

/** The art for a sprite id; the generic "Apparat" for any id without art. */
export function stationSprite(spriteId: string): Sprite {
  return Object.hasOwn(STATION_SPRITES, spriteId) ? STATION_SPRITES[spriteId] : GENERIC_MACHINE;
}
