// Gym Room geometry, in art pixels drawn at a whole-number scale: the door at the start
// end, the stations in a zig-zag (every second one on a front row further down the floor,
// closer together than whole slots), and the Garderobe at the far end. Pure, so the camera
// and Edge chip maths is tested.

/** Room art scale: 3× (`spacing.art-room`), 2× on screens under 480 px tall. */
export const ROOM_SCALE = 3;
export const ROOM_SCALE_SHORT = 2;
/** Viewports shorter than this draw the room at 2×. */
export const SHORT_VIEWPORT_MAX_HEIGHT = 479.98;

/** Width of a slot (the door's, the Garderobe's, one station's hit area at most), in art px. */
export const SLOT_WIDTH = 56;
/** Stations stand this many art px apart along the room (back and front rows alternate). */
export const STATION_PITCH = 40;
/** The front row stands this many art px further down the floor than the back row. */
export const ROW_DROP = 72;
/** Wall rows above the Hjem scene tile (room for the NESTE marker over tall machines). */
export const TILE_Y = 12;
/** The scene tile's dark base row (its art row 31), where the door and Garderobe stand. */
export const BASE_ROW = TILE_Y + 31;
/** Where the station sprites' feet stand on the floor. */
export const FLOOR_Y = TILE_Y + 44;
/** Buddy's top row: he stands on the floor in front of the door, level with the stations. */
export const BUDDY_TOP = TILE_Y + 14;
/** Tags sit this many art rows under their station's feet. */
const TAG_GAP_ROWS = 3;
/** Space under the front row's tags, in CSS px (a two-line tag and its drop). */
const TAG_ROW_PX = 64;
/** The Edge chip's top row: between the NESTE marker and the tag rows. */
export const EDGE_CHIP_ROW = FLOOR_Y - 22;

/** Slots in a room with `stationCount` stations: the door, the stations, the Garderobe. */
export function slotCount(stationCount: number): number {
  return stationCount + 2;
}

/** Station `index`'s row: 0 on the back row (the bench, then every second one), 1 in front. */
export function stationRow(index: number): 0 | 1 {
  return index % 2 === 1 ? 1 : 0;
}

/** A slot's row: a station's own, the door and the Garderobe stand on the back row. */
function slotRow(slot: number, stationCount: number): 0 | 1 {
  return slot >= 1 && slot <= stationCount ? stationRow(slot - 1) : 0;
}

/** Where station `index`'s sprite feet stand, in art rows. */
export function stationFeetRow(index: number): number {
  return FLOOR_Y + stationRow(index) * ROW_DROP;
}

/** The centre of a slot in art px: the door, the stations `STATION_PITCH` apart, the Garderobe. */
function slotCenterArt(slot: number, stationCount: number): number {
  const half = SLOT_WIDTH / 2;
  if (slot <= 0) return half;
  const lastStation = SLOT_WIDTH + half + (stationCount - 1) * STATION_PITCH;
  if (slot <= stationCount) return SLOT_WIDTH + half + (slot - 1) * STATION_PITCH;
  // The Garderobe's slot starts half a slot past the last station's centre.
  return stationCount > 0 ? lastStation + SLOT_WIDTH : SLOT_WIDTH + half;
}

/** The room's width in CSS px. */
export function roomWidth(stationCount: number, scale: number): number {
  return (slotCenterArt(stationCount + 1, stationCount) + SLOT_WIDTH / 2) * scale;
}

/** The left edge of a slot's `SLOT_WIDTH` box in CSS px (slot 0 is the door, the last the Garderobe). */
export function slotLeft(slot: number, stationCount: number, scale: number): number {
  return (slotCenterArt(slot, stationCount) - SLOT_WIDTH / 2) * scale;
}

/** The centre of station `index` (0-based) in CSS px. */
export function stationCenter(index: number, scale: number): number {
  return (SLOT_WIDTH + SLOT_WIDTH / 2 + index * STATION_PITCH) * scale;
}

/** The left edge of a sprite of `width` art px centred in a slot, on a whole art pixel. */
export function spriteLeft(slot: number, stationCount: number, width: number, scale: number): number {
  return slotLeft(slot, stationCount, scale) + Math.floor((SLOT_WIDTH - width) / 2) * scale;
}

/** The top of station `index`'s tag in CSS px: under its sprite, on its row. */
export function tagTop(index: number, scale: number): number {
  return (stationFeetRow(index) + TAG_GAP_ROWS) * scale;
}

/** A tag's height in CSS px, with room for its drop (one line; tags never wrap at 3×). */
export const TAG_HEIGHT_PX = 56;
/** Floor props stand with their bottom rows between these art rows (lower ones are clipped on short views). */
export const DECOR_FLOOR_TOP = BASE_ROW + 16;
export const DECOR_FLOOR_BOTTOM = FLOOR_Y + ROW_DROP + 110;

/**
 * Where floor props keep out, in art px: each station's machine and its tag (tags are CSS px,
 * so they are widest at 2×), the door and the Garderobe with its rug.
 */
export function decorKeepOut(stationCount: number, spriteHeights: readonly number[]): {
  left: number;
  top: number;
  right: number;
  bottom: number;
}[] {
  const boxes = spriteHeights.map((height, i) => {
    const centre = SLOT_WIDTH + SLOT_WIDTH / 2 + i * STATION_PITCH;
    const feet = stationFeetRow(i);
    return { left: centre - 38, top: feet - height - 14, right: centre + 38, bottom: feet + TAG_GAP_ROWS + 30 };
  });
  const garderobe = slotCenterArt(stationCount + 1, stationCount);
  boxes.push({ left: 0, top: 0, right: SLOT_WIDTH, bottom: FLOOR_Y + 6 });
  boxes.push({ left: garderobe - SLOT_WIDTH / 2, top: 0, right: garderobe + SLOT_WIDTH / 2, bottom: FLOOR_Y + 14 });
  return boxes;
}

/**
 * The vertical camera (CSS px) that keeps station `index` (its sprite of `spriteHeight` art
 * px and its tag) in a room view `viewportHeight` tall: 0 when it fits from the top, else
 * just enough to show the tag, never past the sprite's top.
 */
export function cameraYFor(index: number, spriteHeight: number, scale: number, viewportHeight: number): number {
  const bottom = tagTop(index, scale) + TAG_HEIGHT_PX;
  const top = (stationFeetRow(index) - spriteHeight - 4) * scale;
  return Math.max(0, Math.min(Math.ceil(bottom - viewportHeight), Math.floor(top)));
}

/** The least height of the room's content in CSS px: art, both rows and the front row's tags. */
export function roomContentHeight(scale: number): number {
  return (FLOOR_Y + ROW_DROP + TAG_GAP_ROWS) * scale + TAG_ROW_PX;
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

/**
 * Per station: whether it is in view, by the Edge chips' rule (its centre is neither before
 * the view's start nor past its end). The Mini-map's bracket surrounds these.
 */
export function stationsInView(stationCount: number, scale: number, camera: number, viewport: number): boolean[] {
  return Array.from({ length: stationCount }, (_, i) => {
    const center = stationCenter(i, scale);
    return center >= camera && center <= camera + viewport;
  });
}

// ---------- Walking (Story 1.6) ----------
// Buddy's position is kept in art px (his sprite's top-left), so it survives a scale change.

/** Walk speed in art px per second (840 CSS px/s at 3×: one slot in 0.2 s). */
export const WALK_SPEED = 280;
/** No walk takes longer than this, in seconds. */
export const WALK_MAX_SECONDS = 1.2;
/** Footsteps on the walk path are this many art px apart. */
export const FOOTSTEP_SPACING = 8;
/** The Joystick's top speed in art px per second (400 CSS px/s at 3×), slower than a tap-to-walk. */
export const JOYSTICK_SPEED = 400 / ROOM_SCALE;
/** The slowest a held Joystick moves him, as a share of its top speed. */
export const JOYSTICK_MIN_STRENGTH = 0.3;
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

/** The slot of a spot: stations follow the door, the Garderobe is last (slot `stationCount + 1`). */
export function spotSlot(spot: Spot, stationCount: number): number {
  return spot.kind === "station" ? spot.index + 1 : slotCount(stationCount) - 1;
}

/**
 * Buddy's top-left (art px) when he stands centred on `slot`, on its row's standing row; in
 * the Garderobe slot that puts his feet on its mint rug.
 */
export function slotStandingPoint(slot: number, stationCount: number, buddyWidth: number): ArtPoint {
  return {
    x: slotCenterArt(slot, stationCount) - SLOT_WIDTH / 2 + Math.floor((SLOT_WIDTH - buddyWidth) / 2),
    y: BUDDY_TOP + slotRow(slot, stationCount) * ROW_DROP,
  };
}

/**
 * The spot nearest to Buddy's top-left `point` (art px): the station or Garderobe whose
 * standing point is closest, within `radius` when given; the door is no spot.
 */
export function spotAtPoint(
  point: ArtPoint,
  stationCount: number,
  buddyWidth: number,
  radius = Infinity,
): Spot | undefined {
  let best = 0;
  let bestDistance = Infinity;
  for (let slot = 0; slot < slotCount(stationCount); slot++) {
    const stand = slotStandingPoint(slot, stationCount, buddyWidth);
    const distance = Math.hypot(stand.x - point.x, stand.y - point.y);
    if (distance < bestDistance) {
      best = slot;
      bestDistance = distance;
    }
  }
  if (best === 0 || bestDistance > radius) return undefined;
  if (best === slotCount(stationCount) - 1) return { kind: "garderobe" };
  return { kind: "station", index: best - 1 };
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
 * How hard a Joystick drag pushes (CSS px from its centre): 0 inside the deadzone, then from
 * `JOYSTICK_MIN_STRENGTH` up to 1 at `radius`, in steps of 0.1 (so a drag only re-renders
 * when the speed really changes).
 */
export function joystickStrength(dx: number, dy: number, radius: number, deadzone = JOYSTICK_DEADZONE): number {
  const distance = Math.hypot(dx, dy);
  if (distance < deadzone) return 0;
  const share = Math.min(1, (distance - deadzone) / Math.max(1, radius - deadzone));
  return Math.round((JOYSTICK_MIN_STRENGTH + (1 - JOYSTICK_MIN_STRENGTH) * share) * 10) / 10;
}

/**
 * Clamps Buddy's top-left (art px) to the room and to its floor: from 8 rows above the back
 * row's standing row down to `maxY` (the bottom of what the room view shows), never less
 * than the front row's standing row.
 */
export function clampToFloor(point: ArtPoint, stationCount: number, buddyWidth: number, maxY = 0): ArtPoint {
  const maxX = roomWidth(stationCount, 1) - buddyWidth;
  return {
    x: Math.min(Math.max(0, point.x), maxX),
    y: Math.min(Math.max(BUDDY_TOP - FLOOR_BAND_ROWS, point.y), Math.max(BUDDY_TOP + ROW_DROP, maxY)),
  };
}

/** A Joystick release counts as arriving only this close (art px) to a spot's standing point. */
export const ARRIVE_RADIUS = 28;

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
