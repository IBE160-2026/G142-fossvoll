// Gym Room geometry: a one-row strip of equal slots (door, stations, Garderobe), in art
// pixels drawn at a whole-number scale. Pure, so the camera and Edge chip maths is tested.

/** Room art scale: 3× (`spacing.art-room`), 2× on screens under 480 px tall. */
export const ROOM_SCALE = 3;
export const ROOM_SCALE_SHORT = 2;
/** Viewports shorter than this draw the room at 2×. */
export const SHORT_VIEWPORT_MAX_HEIGHT = 479.98;

/** Width of every slot (door, each station, Garderobe), in art px. */
export const SLOT_WIDTH = 56;
/** Wall rows above the Hjem scene tile (room for the NESTE marker over tall machines). */
export const TILE_Y = 12;
/** The scene tile's dark base row (its art row 31), where the door and Garderobe stand. */
export const BASE_ROW = TILE_Y + 31;
/** Where the station sprites' feet stand on the floor. */
export const FLOOR_Y = TILE_Y + 44;
/** Buddy's top row: he stands on the floor in front of the door, level with the stations. */
export const BUDDY_TOP = TILE_Y + 14;
/** Tags sit this many art rows under the station feet. */
const TAG_GAP_ROWS = 3;
/** Every second station's tag drops this many CSS px, so neighbouring tags never overlap. */
export const TAG_STAGGER_PX = 52;
/** Space under the lower tag row, in CSS px (a two-line tag and its drop). */
const TAG_ROW_PX = 64;
/** The Edge chip's top row: between the NESTE marker and the tag rows. */
export const EDGE_CHIP_ROW = FLOOR_Y - 22;

/** Slots in a room with `stationCount` stations: the door, the stations, the Garderobe. */
export function slotCount(stationCount: number): number {
  return stationCount + 2;
}

/** The room's width in CSS px. */
export function roomWidth(stationCount: number, scale: number): number {
  return slotCount(stationCount) * SLOT_WIDTH * scale;
}

/** The left edge of a slot in CSS px (slot 0 is the door, the last the Garderobe). */
export function slotLeft(slot: number, scale: number): number {
  return slot * SLOT_WIDTH * scale;
}

/** The centre of station `index` (0-based) in CSS px. */
export function stationCenter(index: number, scale: number): number {
  return slotLeft(index + 1, scale) + (SLOT_WIDTH * scale) / 2;
}

/** The left edge of a sprite of `width` art px centred in a slot, on a whole art pixel. */
export function spriteLeft(slot: number, width: number, scale: number): number {
  return slotLeft(slot, scale) + Math.floor((SLOT_WIDTH - width) / 2) * scale;
}

/** The top of station `index`'s tag in CSS px (every second one a row lower). */
export function tagTop(index: number, scale: number): number {
  return (FLOOR_Y + TAG_GAP_ROWS) * scale + (index % 2 === 1 ? TAG_STAGGER_PX : 0);
}

/** The least height of the room's content in CSS px: art, both tag rows and their drops. */
export function roomContentHeight(scale: number): number {
  return (FLOOR_Y + TAG_GAP_ROWS) * scale + TAG_STAGGER_PX + TAG_ROW_PX;
}

/** The camera's largest offset: 0 when the room fits the viewport. */
export function maxCamera(width: number, viewport: number): number {
  return Math.max(0, width - viewport);
}

export function clampCamera(x: number, width: number, viewport: number): number {
  return Math.min(Math.max(0, Math.round(x)), maxCamera(width, viewport));
}

/**
 * The camera offset that brings [left, right] (room CSS px) into view: unchanged when it
 * already is, else centred on it (clamped to the room).
 */
export function cameraToShow(
  camera: number,
  left: number,
  right: number,
  width: number,
  viewport: number,
): number {
  if (left >= camera && right <= camera + viewport) return camera;
  return clampCamera((left + right) / 2 - viewport / 2, width, viewport);
}

/**
 * How many Exercises are on stations past each edge of the view (a station counts when its
 * centre is past the edge). The Edge chip shows only for a count above 0.
 */
export function exercisesPastEdges(
  stationSizes: readonly number[],
  scale: number,
  camera: number,
  viewport: number,
): { start: number; end: number } {
  let start = 0;
  let end = 0;
  stationSizes.forEach((size, i) => {
    const center = stationCenter(i, scale);
    if (center < camera) start += size;
    else if (center > camera + viewport) end += size;
  });
  return { start, end };
}
