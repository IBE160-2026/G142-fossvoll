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
 * How many not-done Exercises are on stations past each edge of the view (a station counts
 * when its centre is past the edge); `remainingPerStation` holds each station's not-done
 * count. The Edge chip shows only for a count above 0.
 */
export function exercisesPastEdges(
  remainingPerStation: readonly number[],
  scale: number,
  camera: number,
  viewport: number,
): { start: number; end: number } {
  let start = 0;
  let end = 0;
  remainingPerStation.forEach((remaining, i) => {
    const center = stationCenter(i, scale);
    if (center < camera) start += remaining;
    else if (center > camera + viewport) end += remaining;
  });
  return { start, end };
}

// ---------- Walking (Story 1.6) ----------
// Buddy's position is kept in art px (his sprite's top-left), so it survives a scale change.

/** Walk speed in art px per second (840 CSS px/s at 3×: one slot in 0.2 s). */
export const WALK_SPEED = 280;
/** No walk takes longer than this, in seconds. */
export const WALK_MAX_SECONDS = 1.2;
/** Footsteps on the walk path are this many art px apart. */
export const FOOTSTEP_SPACING = 8;
/** The Joystick's floor band: Buddy may rise this many art px above his standing row. */
export const FLOOR_BAND_ROWS = 8;
/** The Joystick ignores a drag closer than this to its centre, in CSS px. */
export const JOYSTICK_DEADZONE = 12;

/**
 * Where Buddy can be sent: a station or the Garderobe. A station's `index` is 0-based in
 * station order (the bench is 0), not the 1-based Workout number on its tag badge.
 */
export type Spot = { kind: "station"; index: number } | { kind: "garderobe" };

export interface ArtPoint {
  x: number;
  y: number;
}

/** The slot of a spot: stations follow the door, the Garderobe is last. */
export function spotSlot(spot: Spot, stationCount: number): number {
  return spot.kind === "station" ? spot.index + 1 : slotCount(stationCount) - 1;
}

/**
 * Buddy's top-left (art px) when he stands centred in `slot` on the standing row; in the
 * Garderobe slot that puts his feet on its mint rug.
 */
export function slotStandingPoint(slot: number, buddyWidth: number): ArtPoint {
  return { x: slot * SLOT_WIDTH + Math.floor((SLOT_WIDTH - buddyWidth) / 2), y: BUDDY_TOP };
}

/** The spot whose slot holds art-px x (Buddy's centre); the door slot is no spot. */
export function spotAtX(x: number, stationCount: number): Spot | undefined {
  const last = slotCount(stationCount) - 1;
  const slot = Math.min(Math.max(0, Math.floor(x / SLOT_WIDTH)), last);
  if (slot === 0) return undefined;
  if (slot === last) return { kind: "garderobe" };
  return { kind: "station", index: slot - 1 };
}

/** A walk's duration in seconds: `distance` CSS px at the walk speed, capped at 1.2 s. */
export function walkDuration(distance: number, scale: number): number {
  return Math.min(WALK_MAX_SECONDS, distance / (WALK_SPEED * scale));
}

/**
 * The walk path's footsteps (art px centres) from `from` to `to`: one every 8 art px along
 * the straight line, neither on the start nor on the target, alternating one row up and down.
 */
export function footsteps(from: ArtPoint, to: ArtPoint): ArtPoint[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const count = Math.max(0, Math.ceil(distance / FOOTSTEP_SPACING) - 1);
  const steps: ArtPoint[] = [];
  for (let k = 1; k <= count; k++) {
    const t = (k * FOOTSTEP_SPACING) / distance;
    steps.push({
      x: Math.round(from.x + dx * t),
      y: Math.round(from.y + dy * t) + (k % 2 === 1 ? -1 : 1),
    });
  }
  return steps;
}

/**
 * A Joystick drag (CSS px from its centre, y down) snapped to one of 8 directions 45° apart,
 * as a unit vector; `undefined` inside the deadzone.
 */
export function snapDirection(dx: number, dy: number, deadzone = JOYSTICK_DEADZONE): ArtPoint | undefined {
  if (Math.hypot(dx, dy) < deadzone) return undefined;
  const sector = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
  const angle = (sector * Math.PI) / 4;
  // Exact zeros and ±1 on the axes, so a straight drag never drifts.
  const round = (v: number) => (Math.abs(v) < 1e-9 ? 0 : Math.abs(Math.abs(v) - 1) < 1e-9 ? Math.sign(v) : v);
  return { x: round(Math.cos(angle)), y: round(Math.sin(angle)) };
}

/**
 * Clamps Buddy's top-left (art px) to the room and to the floor band: from 8 rows above his
 * standing row down to it.
 */
export function clampToFloor(point: ArtPoint, stationCount: number, buddyWidth: number): ArtPoint {
  const maxX = slotCount(stationCount) * SLOT_WIDTH - buddyWidth;
  return {
    x: Math.min(Math.max(0, point.x), maxX),
    y: Math.min(Math.max(BUDDY_TOP - FLOOR_BAND_ROWS, point.y), BUDDY_TOP),
  };
}

/**
 * The nearest station (0-based) past an edge of the view, as the Edge chip counts it (its
 * centre past the edge), among those `eligible` allows (e.g. not done); `undefined` when
 * none is.
 */
export function stationPastEdge(
  edge: "start" | "end",
  stationCount: number,
  scale: number,
  camera: number,
  viewport: number,
  eligible: (index: number) => boolean = () => true,
): number | undefined {
  if (edge === "start") {
    for (let i = stationCount - 1; i >= 0; i--) if (stationCenter(i, scale) < camera && eligible(i)) return i;
  } else {
    for (let i = 0; i < stationCount; i++) if (stationCenter(i, scale) > camera + viewport && eligible(i)) return i;
  }
  return undefined;
}
