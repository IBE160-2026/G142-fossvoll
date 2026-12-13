"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FocusEvent } from "react";
import ui from "@content/ui.nb.json";
import { content, exerciseName, format, GENERIC_SPRITE_ID, spriteIdOf } from "@/content";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { SCENE_EDGE_TILE, SCENE_EDGE_TILE_WIDTH, SCENE_HEIGHT } from "@/features/hjem/art/scene-hjem";
import { Buddy } from "@/features/hjem/Buddy";
import { BUDDY_HEIGHT, BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import { BackIcon, CheckIcon, CursorIcon, MoreIcon, RightIcon } from "@/features/kit/icons";
import type { SessionSnapshot } from "@/rules/session";
import type { LoggedSet } from "@/rules/logging";
import {
  exerciseState,
  notDoneCount,
  sessionProgress,
  stationCurrentExercise,
  stations,
  stationState,
  type MachineStation,
  type ProgressState,
  type StationExercise,
} from "@/rules/stations";
import { decorSeed, scatterDecor } from "./art/floor-decor";
import { ENTRANCE_DOOR, GARDEROBE } from "./art/room-fixtures";
import { stationSprite } from "./art/sprite";
import { Joystick, useFloatingJoystick } from "./Joystick";
import {
  ARRIVE_RADIUS,
  BASE_ROW,
  cameraToShow,
  cameraYFor,
  decorKeepOut,
  DECOR_FLOOR_BOTTOM,
  DECOR_FLOOR_TOP,
  clampCamera,
  clampToFloor,
  EDGE_CHIP_ROW,
  exercisesPastEdges,
  FLOOR_Y,
  JOYSTICK_SPEED,
  footsteps,
  maxCamera,
  roomContentHeight,
  roomWidth,
  slotCount,
  slotLeft,
  slotStandingPoint,
  spotAtPoint,
  spotSlot,
  spriteLeft,
  stationCenter,
  stationFeetRow,
  stationPastEdge,
  stationRow,
  stationsInView,
  ROW_DROP,
  SLOT_WIDTH,
  STATION_PITCH,
  TILE_Y,
  tagTop,
  TAG_HEIGHT_PX,
  walkDuration,
  type ArtPoint,
  type Spot,
} from "./room-layout";
import { StationSprite } from "./StationSprite";
import { StationTag } from "./StationTag";
import { useCoarsePointer } from "./use-coarse-pointer";
import { useRoomScale } from "./use-room-scale";
import { XpPop } from "./XpPop";

/** The door's last art row is the scene's dark base row. */
const DOOR_TOP = BASE_ROW - (ENTRANCE_DOOR.height - 1);
/** The Garderobe sprite's art row 32 is the dark base row (its rug lies on the floor). */
const GARDEROBE_TOP = BASE_ROW - 32;
/** Space between the Garderobe sign and the NESTE marker under it, in CSS px. */
const SIGN_MARKER_GAP = 6;
/** Floor rows drawn under the scene tile; the viewport clips what it does not need. */
const FLOOR_ROWS = 400;
/** The room view never gets shorter than this (CSS px): one machine and its tag. */
const ROOM_MIN_HEIGHT_PX = 180;
/** Space kept around a focused tag when the camera pans to it (its focus ring). */
const FOCUS_MARGIN = 16;
/** Buddy starts every load at the entrance door. */
const DOOR_SPOT = slotStandingPoint(0, 0, BUDDY_WIDTH);

/**
 * A spot's key for `data-walk-target`, `data-arrived` and the `data-spot` of its tag (or
 * the Garderobe button): "station-<index>" with the 0-based station index (the bench is
 * "station-0", though its tag badge reads 1), or "garderobe".
 */
export const spotKey = (spot: Spot) => (spot.kind === "station" ? `station-${spot.index}` : "garderobe");
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The finish: Buddy cheers on the rug this long, then walks out through the opening… */
export const FINISH_CHEER_MS = 1200;
/** …for this long. The whole animation stays within 2 s. */
export const FINISH_EXIT_MS = 600;
/** Under reduced motion: a static cheer frame for this short beat, with no walk. */
export const FINISH_STILL_MS = 800;
/** The clock `requestAnimationFrame` stamps its frames with (used in handlers only). */
const clock = () => performance.now();

const LIST = new Intl.ListFormat("nb", { style: "long", type: "conjunction" });
const equipmentName = (id: string) =>
  content.equipment.find((e) => e.id === id)?.name ??
  content.sprites.find((s) => s.id === GENERIC_SPRITE_ID)?.name ??
  id;

/** A name with its state: "…, neste", "…, ferdig", or as it is (later). */
const withState = (name: string, state: ProgressState) =>
  state === "later" ? name : format(ui[state === "done" ? "rom.tag.done" : "rom.tag.next"], { name });

/**
 * A tag's accessible name: the Exercise it shows with its state ("Benkpress, øvelse 1 av 6,
 * neste" / "…, ferdig" / "Nedtrekk, øvelse 5 av 6"); a shared station adds its Equipment and
 * its other Exercises with theirs ("Knebøystativ, også Knebøy, ferdig").
 */
function tagLabel(
  station: MachineStation,
  shown: StationExercise,
  sets: readonly LoggedSet[],
  next: number | undefined,
  total: number,
): string {
  const label = withState(
    format(ui["rom.tag.name"], { exercise: exerciseName(shown.exerciseId), n: shown.number, total }),
    exerciseState(shown, sets, next),
  );
  const others = station.exercises
    .filter((e) => e !== shown)
    .map((e) => withState(exerciseName(e.exerciseId), exerciseState(e, sets, next)));
  if (others.length > 0) {
    return format(ui["rom.tag.shared"], {
      name: label,
      equipment: equipmentName(station.equipmentId),
      others: LIST.format(others),
    });
  }
  return label;
}

/** The wall and floor: the Hjem scene tile, its plank row repeated above, its floor below. */
function RoomBackground({ width, scale }: { width: number; scale: number }) {
  return (
    <svg
      className="room-sprite absolute top-0 left-0 block"
      width={width}
      height="100%"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="room-wall" patternUnits="userSpaceOnUse" width={SCENE_EDGE_TILE_WIDTH} height={1}>
          <ArtPaths paths={SCENE_EDGE_TILE} />
        </pattern>
        <pattern
          id="room-tile"
          patternUnits="userSpaceOnUse"
          y={TILE_Y}
          width={SCENE_EDGE_TILE_WIDTH}
          height={SCENE_HEIGHT}
        >
          <ArtPaths paths={SCENE_EDGE_TILE} />
        </pattern>
        {/* The tile's last 6 floor rows (one seam period), repeated downwards. */}
        <pattern
          id="room-floor"
          patternUnits="userSpaceOnUse"
          y={TILE_Y + SCENE_HEIGHT}
          width={SCENE_EDGE_TILE_WIDTH}
          height={6}
        >
          <g transform={`translate(0 ${6 - SCENE_HEIGHT})`}>
            <ArtPaths paths={SCENE_EDGE_TILE} />
          </g>
        </pattern>
      </defs>
      <g transform={`scale(${scale})`}>
        <rect x={0} y={0} width={width / scale} height={TILE_Y} fill="url(#room-wall)" />
        <rect x={0} y={TILE_Y} width={width / scale} height={SCENE_HEIGHT} fill="url(#room-tile)" />
        <rect x={0} y={TILE_Y + SCENE_HEIGHT} width={width / scale} height={FLOOR_ROWS} fill="url(#room-floor)" />
      </g>
    </svg>
  );
}

/** A rectangle in art px as path data. */
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h-${w}z`;

/**
 * One target bracket at the outer corner (x, y), its arms running inwards along (dx, dy):
 * 6 art px arms, a 1 px cream line inside a 1 px ink outline.
 */
function bracket(x: number, y: number, dx: 1 | -1, dy: 1 | -1): { ink: string; cream: string } {
  // Pixel `k` from the outer edge, along each axis.
  const px = (k: number) => (dx > 0 ? x + k : x - 1 - k);
  const py = (k: number) => (dy > 0 ? y + k : y - 1 - k);
  // The rectangle over offsets [x0, x1) × [y0, y1) from the corner.
  const span = (x0: number, x1: number, y0: number, y1: number) =>
    rect(Math.min(px(x0), px(x1 - 1)), Math.min(py(y0), py(y1 - 1)), x1 - x0, y1 - y0);
  return {
    ink: span(0, 6, 0, 3) + span(0, 3, 3, 6),
    cream: span(1, 5, 1, 2) + span(1, 2, 2, 5),
  };
}

/**
 * The walk path (decorative): cream footsteps with an ink outline from Buddy's feet to the
 * target spot, and four corner brackets round the target that blink while it shows.
 */
function WalkPath({ from, to, width, scale }: { from: ArtPoint; to: ArtPoint; width: number; scale: number }) {
  const feet = (p: ArtPoint) => ({ x: p.x + BUDDY_WIDTH / 2, y: p.y + BUDDY_HEIGHT - 2 });
  const steps = footsteps(feet(from), feet(to));
  const left = to.x - 1;
  const right = to.x + BUDDY_WIDTH + 1;
  const top = to.y - 1;
  const bottom = to.y + BUDDY_HEIGHT + 1;
  const corners = [bracket(left, top, 1, 1), bracket(right, top, -1, 1), bracket(left, bottom, 1, -1), bracket(right, bottom, -1, -1)];
  // Tall enough for footsteps from a lower start (front row → back row) too.
  const height = Math.max(bottom, from.y + BUDDY_HEIGHT + 1) + 2;
  return (
    <svg
      className="walk-path room-sprite absolute top-0 left-0 block"
      width={width}
      height={height * scale}
      viewBox={`0 0 ${width / scale} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path style={{ fill: "var(--walk-path-footstep-outline)" }} d={steps.map((p) => rect(p.x - 2, p.y - 2, 4, 4)).join("")} />
      <path style={{ fill: "var(--walk-path-footstep)" }} d={steps.map((p) => rect(p.x - 1, p.y - 1, 2, 2)).join("")} />
      <g className="walk-path-target animate-px-blink">
        <path style={{ fill: "var(--walk-path-target-bracket-outline)" }} d={corners.map((c) => c.ink).join("")} />
        <path style={{ fill: "var(--walk-path-target-bracket)" }} d={corners.map((c) => c.cream).join("")} />
      </g>
    </svg>
  );
}

interface RoomViewProps {
  snapshot: SessionSnapshot;
  /** The Session's live Sets: they drive each tag's Exercise and state, NESTE and the Edge chips. */
  sets: readonly LoggedSet[];
  /** The open Logging sheet's station (0-based) and Exercise: that tag shows it. */
  active?: { station: number; exerciseId: string };
  /**
   * Buddy arrived at a station or the Garderobe: once per arrival, at the end of a
   * tap-to-walk or on releasing the Joystick in that slot (never at the door). A station's
   * `index` is 0-based in station order, not the 1-based number on its tag badge.
   */
  onArrive: (spot: Spot) => void;
  /**
   * Buddy leaves where he stands: a walk starts towards `destination` (never a walk to the
   * spot he already stands on), or the Joystick first moves him (`destination` undefined).
   * Under reduced motion it fires just before the instant arrival.
   */
  onLeave?: (destination?: Spot) => void;
  /**
   * Where Buddy stands on load (a 0-based station index; resuming a Session): placed there
   * with the camera on him, without an arrival. Default: the entrance door.
   */
  initialStation?: number;
  /**
   * A station Buddy has arrived at on a phone: a small box per Exercise there under its tag.
   * `focus` grows per arrival (focus moves to the first box).
   */
  choosing?: { spot: Spot; focus: number };
  /** A box picked: open the sheet for that Exercise. */
  onChoose?: (exerciseId: string) => void;
  /** The Garderobe's box ("Avslutt økta") picked. */
  onChooseFinish?: () => void;
  /**
   * A walk asked for from outside the room (a Mini-map square): each new `key` sends Buddy
   * to that station (0-based) by tap-to-walk, as a tap on its art would.
   */
  walkRequest?: { station: number; key: number };
  /** That request was not walked (a finger holds the Joystick), so no arrival follows. */
  onWalkRequestIgnored?: (key: number) => void;
  /** Per station, whether it is in view (the Edge chips' rule); on each change once measured. */
  onViewChange?: (inView: boolean[]) => void;
  /** A logged Set's XP: each new `key` pops "+<xp> XP" over Buddy. */
  xpPop?: { key: number; xp: number };
  /** Buddy has a tip (a progression nudge): a "!" Emote bubble over him, a button named `label`. */
  emote?: { label: string; onTap: () => void };
  /**
   * The finish animation (a finish with Sets is saved): Buddy stands on the Garderobe rug and
   * cheers with the golden glow for `FINISH_CHEER_MS`, then walks out through the opening
   * (`FINISH_EXIT_MS`). Under reduced motion he only cheers, on a static frame.
   */
  finishing?: boolean;
}

/** A tap-to-walk in progress: a straight line in art px, timed in ms. */
interface Walk {
  spot: Spot;
  from: ArtPoint;
  to: ArtPoint;
  start: number;
  duration: number;
}

/**
 * The Gym Room, generated from the Session snapshot: the door and Buddy at the start end,
 * one station per Equipment type in a zig-zag (every second one on a front row further down
 * the floor), and the Garderobe at the far end.
 * DOM, not canvas. When the room is wider than the screen the camera clips it, with an
 * edge fade and an Edge chip; focusing a tag or the Garderobe pans the camera to it.
 *
 * Buddy walks to a station (its tag or art slot), the Garderobe, or past an Edge chip along
 * a drawn path, and on touch screens with the Joystick. Each frame moves him and the camera
 * through refs and transforms. React state changes on start, stop and arrival, and mid-walk
 * only when the camera's move changes the Edge chips or fades.
 */
export function RoomView({
  snapshot,
  sets,
  active,
  onArrive,
  onLeave,
  initialStation,
  choosing,
  onChoose,
  onChooseFinish,
  walkRequest,
  onWalkRequestIgnored,
  onViewChange,
  xpPop,
  emote,
  finishing = false,
}: RoomViewProps) {
  const scale = useRoomScale();
  const list = useMemo(() => stations(snapshot), [snapshot]);
  const { next, total } = sessionProgress(snapshot, sets);
  // Per station: its not-done Exercises (the Edge chips count them; 0 = done).
  const remaining = list.map((station) => notDoneCount(station, sets));
  const width = roomWidth(list.length, scale);
  // Floor props at seeded-random spots: the same room every time for the same Workout.
  const decor = useMemo(() => {
    const count = list.length;
    const stands = Array.from({ length: count + 2 }, (_, slot) => slotStandingPoint(slot, count, BUDDY_WIDTH));
    return scatterDecor({
      width: roomWidth(count, 1),
      floorTop: DECOR_FLOOR_TOP,
      floorBottom: DECOR_FLOOR_BOTTOM,
      keepOut: decorKeepOut(
        count,
        list.map((s) => stationSprite(spriteIdOf(s.equipmentId)).height),
      ),
      lanes: stands.slice(1).map((to, k) => ({ from: stands[k], to })),
      buddy: { width: BUDDY_WIDTH, height: BUDDY_HEIGHT },
      seed: decorSeed(snapshot.workoutId),
    });
  }, [list, snapshot.workoutId]);
  const lastSlot = slotCount(list.length) - 1;

  const joystick = useCoarsePointer();

  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const buddyRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [cameraTarget, setCameraTarget] = useState(0);
  const camera = clampCamera(cameraTarget, width, viewport);
  // The vertical camera: with the sheet open at a station in a short room view (a phone),
  // the view moves down just enough to keep that machine and its tag in sight.
  const activeSprite =
    active && list[active.station] ? stationSprite(spriteIdOf(list[active.station].equipmentId)) : undefined;
  const activeCameraY =
    active && activeSprite && viewportHeight > 0
      ? cameraYFor(active.station, activeSprite.height, scale, viewportHeight)
      : 0;
  // A focused tag or the Garderobe button below (or above) the view moves it to show the
  // control fully (e.g. a front-row tag under a phone's sheet). Kept for this sheet only: a
  // new sheet (or none) and any walk go back to the active machine's rule.
  const activeKey = active ? `${active.station}:${active.exerciseId}` : "";
  const [focusCamera, setFocusCamera] = useState<{ activeKey: string; y: number } | null>(null);
  const cameraY = focusCamera && focusCamera.activeKey === activeKey ? focusCamera.y : activeCameraY;
  const cameraYNow = useRef(cameraY);
  useLayoutEffect(() => {
    cameraYNow.current = cameraY;
  }, [cameraY]);

  // Set on start, stop and arrival: the path, Buddy's pose and facing.
  const [path, setPath] = useState<{ from: ArtPoint; to: ArtPoint; key: string } | null>(null);
  const [pose, setPose] = useState<"idle" | "walk">("idle");
  // The finish's last beat: Buddy walks out through the Garderobe opening.
  const [exiting, setExiting] = useState(false);
  const [facing, setFacing] = useState<"left" | "right">("right");
  // The last arrival (`data-arrived`), cleared when Buddy moves again: Story 1.7's hook.
  const [arrived, setArrived] = useState<string | undefined>(undefined);

  // Per frame, in refs: Buddy's top-left (art px), the walk or Joystick drive, the camera.
  const position = useRef<ArtPoint>(
    initialStation !== undefined && initialStation >= 0 && initialStation < list.length
      ? slotStandingPoint(initialStation + 1, list.length, BUDDY_WIDTH)
      : DOOR_SPOT,
  );
  const walking = useRef<Walk | null>(null);
  const steering = useRef<{ direction?: ArtPoint; strength: number; moved: boolean } | null>(null);
  const frame = useRef(0);
  const lastFrame = useRef(0);
  const cameraNow = useRef(camera);
  const live = useRef({ scale, width, viewport, viewportHeight, cameraY, activeKey, count: list.length, remaining, onArrive, onLeave });

  useLayoutEffect(() => {
    live.current = { scale, width, viewport, viewportHeight, cameraY, activeKey, count: list.length, remaining, onArrive, onLeave };
  });
  useLayoutEffect(() => {
    cameraNow.current = camera;
  }, [camera]);
  useLayoutEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Draws Buddy where `position` says, on whole CSS px. */
  const placeBuddy = () => {
    const element = buddyRef.current;
    if (!element) return;
    const { scale } = live.current;
    const { x, y } = position.current;
    element.style.transform = `translate(${Math.round(x * scale)}px, ${Math.round(y * scale)}px)`;
  };

  /**
   * Whether the Edge chips, the fades or the stations in view (the Mini-map's bracket) would
   * change between two camera offsets.
   */
  const chipsChange = (from: number, to: number) => {
    const { scale, width, viewport, remaining, count } = live.current;
    const a = exercisesPastEdges(remaining, scale, from, viewport);
    const b = exercisesPastEdges(remaining, scale, to, viewport);
    const max = maxCamera(width, viewport);
    const inView = (camera: number) => stationsInView(count, scale, camera, viewport).join();
    return (
      a.start !== b.start ||
      a.end !== b.end ||
      (from > 0) !== (to > 0) ||
      (from < max) !== (to < max) ||
      inView(from) !== inView(to)
    );
  };

  /** Centres the camera on Buddy (clamped), without a transition. */
  const followBuddy = () => {
    const world = worldRef.current;
    const { scale, width, viewport } = live.current;
    if (!world || viewport === 0) return;
    const next = clampCamera((position.current.x + BUDDY_WIDTH / 2) * scale - viewport / 2, width, viewport);
    const previous = cameraNow.current;
    if (next === previous) return;
    cameraNow.current = next;
    world.style.transform = `translate(${-next}px, ${-cameraYNow.current}px)`;
    // React renders the same offset, so the Edge chips and fades keep up.
    if (chipsChange(previous, next)) setCameraTarget(next);
  };

  const setFollowing = (on: boolean) => {
    if (on) worldRef.current?.setAttribute("data-following", "");
    else worldRef.current?.removeAttribute("data-following");
  };

  /**
   * Pans the camera to show a tag or the Garderobe (`[data-camera-target]`), unchanged when
   * it is already in view. Its margins clear the focus ring and, at the start side, the
   * Joystick while it shows (capped so the span still fits the viewport).
   */
  const panTo = (target: HTMLElement) => {
    const world = worldRef.current;
    if (!world) return;
    const { width, viewport } = live.current;
    const box = target.getBoundingClientRect();
    const worldBox = world.getBoundingClientRect();
    // Screen boxes are zoomed (CSS zoom, browser zoom), the camera works in layout px.
    const zoom = world.offsetWidth > 0 ? worldBox.width / world.offsetWidth : 1;
    const left = (box.left - worldBox.left) / zoom;
    const boxWidth = box.width / zoom;
    setCameraTarget(cameraToShow(cameraNow.current, left - FOCUS_MARGIN, left + boxWidth + FOCUS_MARGIN, width, viewport));
    // Vertically too: the whole control inside the view (a cut under reduced motion).
    const { viewportHeight, activeKey } = live.current;
    if (viewportHeight === 0) return;
    const top = (box.top - worldBox.top) / zoom;
    const bottom = top + box.height / zoom;
    const current = cameraYNow.current;
    let y = current;
    if (bottom + FOCUS_MARGIN > y + viewportHeight) y = Math.ceil(bottom + FOCUS_MARGIN - viewportHeight);
    if (top - FOCUS_MARGIN < y) y = Math.max(0, Math.floor(top - FOCUS_MARGIN));
    if (y !== current) setFocusCamera({ activeKey, y });
  };

  /**
   * Buddy stops: idle pose, no path, the camera state in step with what is drawn. A tag
   * focused while he walked (not panned to then) is brought into view now, but not after
   * Joystick steering (`panToFocus` false): focus then moved to the tag he left, and panning
   * to it would swing the camera away from him as he stops.
   */
  const settle = (panToFocus = true) => {
    setPose("idle");
    setPath(null);
    setFollowing(false);
    setCameraTarget(cameraNow.current);
    if (!panToFocus) return;
    const focused = document.activeElement;
    const target = focused instanceof HTMLElement ? focused.closest<HTMLElement>("[data-camera-target]") : null;
    if (target && viewportRef.current?.contains(target)) panTo(target);
  };

  const announceArrival = (spot: Spot) => {
    setArrived(spotKey(spot));
    live.current.onArrive(spot);
  };

  const arrive = (spot: Spot) => {
    walking.current = null;
    settle();
    announceArrival(spot);
  };

  function tick(now: number) {
    frame.current = 0;
    // A long gap (a background tab, a stalled frame) never makes one huge Joystick step.
    const seconds = Math.min(0.1, Math.max(0, now - lastFrame.current) / 1000);
    lastFrame.current = now;
    const walk = walking.current;
    const direction = steering.current?.direction;
    if (walk) {
      const t = walk.duration > 0 ? Math.min(1, Math.max(0, (now - walk.start) / walk.duration)) : 1;
      position.current = {
        x: walk.from.x + (walk.to.x - walk.from.x) * t,
        y: walk.from.y + (walk.to.y - walk.from.y) * t,
      };
      placeBuddy();
      followBuddy();
      if (t >= 1) {
        arrive(walk.spot);
        return;
      }
    } else if (direction && steering.current) {
      const step = JOYSTICK_SPEED * steering.current.strength * seconds;
      const next = clampToFloor(
        { x: position.current.x + direction.x * step, y: position.current.y + direction.y * step },
        live.current.count,
        BUDDY_WIDTH,
        // Anywhere on the floor the room view shows.
        Math.floor((live.current.viewportHeight + live.current.cameraY) / live.current.scale) - BUDDY_HEIGHT - 2,
      );
      if (!steering.current.moved && (next.x !== position.current.x || next.y !== position.current.y)) {
        // He leaves the spot he arrived at.
        steering.current.moved = true;
        setArrived(undefined);
        live.current.onLeave?.();
      }
      position.current = next;
      placeBuddy();
      followBuddy();
    } else {
      return;
    }
    frame.current = requestAnimationFrame(tick);
  }

  const runLoop = () => {
    if (frame.current) return;
    lastFrame.current = clock();
    frame.current = requestAnimationFrame(tick);
  };

  /**
   * Sends Buddy to a spot from wherever he is (a new target mid-walk retargets at once).
   * Under reduced motion he is placed there, the camera cuts and he arrives in this frame.
   * Returns false when he cannot go (a finger holds the Joystick).
   */
  const walkTo = (spot: Spot): boolean => {
    // The Joystick has him while a finger is on it.
    if (steering.current) return false;
    setFocusCamera(null);
    const { scale, count } = live.current;
    const from = { ...position.current };
    const to = slotStandingPoint(spotSlot(spot, count), count, BUDDY_WIDTH);
    const distance = Math.hypot(to.x - from.x, to.y - from.y) * scale;
    if (to.x !== from.x) setFacing(to.x < from.x ? "left" : "right");
    if (distance === 0 || reducedMotion()) {
      walking.current = null;
      position.current = to;
      placeBuddy();
      followBuddy();
      if (distance > 0) live.current.onLeave?.(spot);
      arrive(spot);
      return true;
    }
    walking.current = { spot, from, to, start: clock(), duration: walkDuration(distance, scale) * 1000 };
    setArrived(undefined);
    setPath({ from, to, key: spotKey(spot) });
    setPose("walk");
    setFollowing(true);
    runLoop();
    // After the walk is set, so focus moved to the destination does not pan the camera.
    live.current.onLeave?.(spot);
    return true;
  };

  // A Mini-map square: walk to its station (an arrival follows, also when he stands there).
  useEffect(() => {
    if (!walkRequest) return;
    if (walkRequest.station < 0 || walkRequest.station >= list.length) return;
    if (!walkTo({ kind: "station", index: walkRequest.station })) onWalkRequestIgnored?.(walkRequest.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per request
  }, [walkRequest?.key]);

  /** The finish starts: any walk or Joystick drive stops; Buddy stands on the rug (no arrival). */
  const standOnRug = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    walking.current = null;
    if (steering.current) floating.cancel();
    steering.current = null;
    setFollowing(false);
    const count = live.current.count;
    position.current = slotStandingPoint(spotSlot({ kind: "garderobe" }, count), count, BUDDY_WIDTH);
    placeBuddy();
    followBuddy();
    setCameraTarget(cameraNow.current);
  };

  // The finish: Buddy cheers on the Garderobe rug, then walks out (not under reduced motion).
  useLayoutEffect(() => {
    if (!finishing) return;
    standOnRug();
    if (reducedMotion()) return;
    const timer = setTimeout(() => setExiting(true), FINISH_CHEER_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the finish starts
  }, [finishing]);

  // ---------- Joystick ----------
  const handleJoystickPress = () => {
    // Touching the Joystick cancels a tap-to-walk and its path; the parent hears he left
    // for nowhere (e.g. a Mini-map square's request is dropped).
    const cancelled = walking.current !== null;
    walking.current = null;
    setFocusCamera(null);
    if (cancelled) live.current.onLeave?.();
    steering.current = { moved: false, strength: 0 };
    setPath(null);
    setPose("idle");
    setFollowing(true);
  };

  const handleJoystickDirection = (direction: ArtPoint | undefined, strength: number) => {
    if (!steering.current) return;
    steering.current.direction = direction;
    steering.current.strength = strength;
    setPose(direction && !reducedMotion() ? "walk" : "idle");
    if (!direction) return;
    if (direction.x !== 0) setFacing(direction.x < 0 ? "left" : "right");
    runLoop();
  };

  const handleJoystickRelease = () => {
    const moved = steering.current?.moved;
    steering.current = null;
    settle(false);
    if (!moved) return;
    // A Joystick move arrives at a spot only when he stops near it (never the door); out on
    // the floor he just stands there.
    const spot = spotAtPoint(position.current, live.current.count, BUDDY_WIDTH, ARRIVE_RADIUS);
    if (spot) announceArrival(spot);
  };

  // The floating Joystick: a finger held on the room floor brings it up under the finger.
  const floating = useFloatingJoystick(joystick, {
    onPress: handleJoystickPress,
    onDirection: handleJoystickDirection,
    onRelease: handleJoystickRelease,
  });

  // The Joystick went away under a finger (e.g. the viewport crossed 1024 px mid-drag): it
  // never releases, so stop steering here, without an arrival.
  useLayoutEffect(() => {
    if (joystick || !steering.current) return;
    floating.cancel();
    steering.current = null;
    settle(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the Joystick hides
  }, [joystick]);

  // A new room scale (e.g. rotating the phone): re-place Buddy and re-centre the camera on
  // him, measured at the new viewport width.
  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (element && live.current.viewport > 0) live.current.viewport = element.clientWidth;
    placeBuddy();
    followBuddy();
    setCameraTarget(cameraNow.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a scale change
  }, [scale]);

  /** An Edge chip: Buddy walks to the nearest station that way with a not-done Exercise. */
  const walkPastEdge = (edge: "start" | "end") => {
    const index = stationPastEdge(edge, list.length, scale, cameraNow.current, viewport, (i) => remaining[i] > 0);
    if (index !== undefined) walkTo({ kind: "station", index });
  };

  // Placed at a station on load: once the viewport is measured, the camera starts on him.
  // A cut, not a pan: the world's style was already computed at offset 0 (measuring the
  // viewport forces it), so the move goes in with the transition off and is flushed before
  // the transition comes back.
  const placed = useRef(false);
  useLayoutEffect(() => {
    if (placed.current || viewport === 0) return;
    placed.current = true;
    if (initialStation === undefined) return;
    const world = worldRef.current;
    setFollowing(true);
    placeBuddy();
    followBuddy();
    if (world) void getComputedStyle(world).transform;
    setFollowing(false);
    setCameraTarget(cameraNow.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on the first measure
  }, [viewport]);

  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const measure = () => {
      setViewport(element.clientWidth);
      setViewportHeight(element.clientHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Focus (keyboard or tap) on a tag or the Garderobe brings it into view; while Buddy
  // moves, the camera follows him instead.
  // (`settle` pans to it when he stops).
  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-camera-target]");
    if (!target || walking.current || steering.current?.direction) return;
    panTo(target);
  };

  // The Garderobe sign's bottom edge (CSS px in the room): with all done, NESTE sits under it.
  const signRef = useRef<HTMLSpanElement>(null);
  const [signBottom, setSignBottom] = useState(0);
  useLayoutEffect(() => {
    const element = signRef.current;
    if (!element) return;
    const measure = () => setSignBottom(element.offsetTop + element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Arriving at a station on a phone: focus moves to its first box.
  const choicesRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (choosing) choicesRef.current?.querySelector<HTMLElement>("button")?.focus();
  }, [choosing?.focus]); // eslint-disable-line react-hooks/exhaustive-deps -- once per arrival
  const choiceIndex = choosing?.spot.kind === "station" ? choosing.spot.index : undefined;
  const choiceStation = choiceIndex !== undefined ? list[choiceIndex] : undefined;

  const nextIndex = list.findIndex((s) => s.exercises.some((e) => e.number === next));
  const nextSprite = nextIndex >= 0 ? stationSprite(spriteIdOf(list[nextIndex].equipmentId)) : undefined;
  // NESTE over the next Exercise's station (its bottom edge 2 art px above the sprite). With
  // all done, over the Garderobe slot's centre: its top edge under the sign, which covers the
  // wall above the Garderobe (`data-at="garderobe"` hangs it from `top`, see rom.css).
  const marker =
    nextSprite && nextIndex >= 0
      ? { left: stationCenter(nextIndex, scale), top: (stationFeetRow(nextIndex) - nextSprite.height - 2) * scale }
      : next === undefined && list.length > 0
        ? {
            left: slotLeft(lastSlot, list.length, scale) + (SLOT_WIDTH * scale) / 2,
            top: Math.max(GARDEROBE_TOP * scale, signBottom + SIGN_MARKER_GAP),
          }
        : undefined;
  const edges = exercisesPastEdges(remaining, scale, camera, viewport);
  const measured = viewport > 0;
  // The stations in view, for the Mini-map's bracket: reported on each change once measured.
  const inViewKey = measured ? stationsInView(list.length, scale, camera, viewport).join() : "";
  useEffect(() => {
    if (inViewKey) onViewChange?.(inViewKey.split(",").map((v) => v === "true"));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on a change of the set only
  }, [inViewKey]);
  // Same-row neighbours stand two pitches apart.
  const tagMaxWidth = 2 * STATION_PITCH * scale - 24;

  return (
    <div
      ref={viewportRef}
      className="room-viewport relative flex-1 overflow-clip"
      // It may be shorter than its content (a phone with the sheet open): the vertical camera
      // then keeps the machine in use in view.
      style={{ minHeight: Math.min(roomContentHeight(scale), ROOM_MIN_HEIGHT_PX) }}
      data-walk-target={path?.key}
      data-arrived={arrived}
      data-joystick={joystick ? "" : undefined}
      onFocus={handleFocus}
      {...floating.handlers}
    >
      <div
        ref={worldRef}
        className="room-world absolute top-0 left-0"
        style={{ width, height: `calc(100% + ${cameraY}px)`, transform: `translate(${-camera}px, ${-cameraY}px)` }}
      >
        <RoomBackground width={Math.max(width, viewport)} scale={scale} />
        {decor.map((item, k) => (
          <StationSprite
            key={k}
            sprite={item.sprite}
            scale={scale}
            className="room-decor"
            style={{ left: item.x * scale, top: (item.feet - item.sprite.height) * scale }}
          />
        ))}
        <StationSprite
          sprite={ENTRANCE_DOOR}
          scale={scale}
          style={{ left: spriteLeft(0, list.length, ENTRANCE_DOOR.width, scale), top: DOOR_TOP * scale }}
        />
        {list.map((station, i) => {
          const sprite = stationSprite(spriteIdOf(station.equipmentId));
          return (
            <StationSprite
              key={station.equipmentId}
              sprite={sprite}
              scale={scale}
              style={{
                left: spriteLeft(i + 1, list.length, sprite.width, scale),
                top: (stationFeetRow(i) - sprite.height) * scale,
              }}
            />
          );
        })}
        <StationSprite
          sprite={GARDEROBE}
          scale={scale}
          style={{ left: spriteLeft(lastSlot, list.length, GARDEROBE.width, scale), top: GARDEROBE_TOP * scale }}
        />
        {/* Tap or click a station's art, or the Garderobe's, to walk there; the door slot and
            the floor do nothing. Pointer only: the tags and the Garderobe button are the
            keyboard and screen reader path. */}
        {list.map((_, i) => (
          <div
            key={spotKey({ kind: "station", index: i })}
            className="room-slot-hit absolute"
            style={{
              left: stationCenter(i, scale) - (STATION_PITCH * scale) / 2,
              top: stationRow(i) * FLOOR_Y * scale,
              width: STATION_PITCH * scale,
              height: (stationRow(i) === 0 ? FLOOR_Y : ROW_DROP) * scale,
            }}
            aria-hidden="true"
            onClick={() => walkTo({ kind: "station", index: i })}
          />
        ))}
        <div
          className="room-slot-hit absolute top-0"
          style={{ left: slotLeft(lastSlot, list.length, scale), width: SLOT_WIDTH * scale, height: FLOOR_Y * scale }}
          aria-hidden="true"
          onClick={() => walkTo({ kind: "garderobe" })}
        />
        {path && !finishing && <WalkPath from={path.from} to={path.to} width={Math.max(width, viewport)} scale={scale} />}
        {/* Under Buddy, so he walks in front of it at the Garderobe. */}
        {marker && (
          <div
            className="next-marker px-box px-outline absolute flex items-center gap-2 px-2 py-1"
            style={marker}
            data-at={nextIndex >= 0 ? spotKey({ kind: "station", index: nextIndex }) : "garderobe"}
            aria-hidden="true"
          >
            <span className="type-pixel-label uppercase">{ui["rom.next-marker"]}</span>
            <MoreIcon scale={3} />
          </div>
        )}
        <div ref={buddyRef} className="room-buddy absolute top-0 left-0">
          <Buddy
            label={ui["buddy.a11y.happy"]}
            scale={scale}
            pose={finishing ? (exiting ? "walk" : "cheer") : pose}
            glow={finishing}
            facing={finishing ? "right" : facing}
            className={exiting ? "buddy-exit" : undefined}
          />
          {xpPop && <XpPop key={xpPop.key} xp={xpPop.xp} />}
          {emote && !finishing && (
            <button
              type="button"
              aria-label={emote.label}
              onClick={emote.onTap}
              className="room-emote emote-bubble px-box px-outline absolute grid place-items-center"
            >
              <span aria-hidden="true" className="room-emote-mark type-pixel-label">
                !
              </span>
            </button>
          )}
        </div>
        {list.map((station, i) => {
          const shown = stationCurrentExercise(station, sets, active?.station === i ? active.exerciseId : undefined);
          return (
            <StationTag
              key={station.equipmentId}
              number={shown.number}
              exercise={exerciseName(shown.exerciseId)}
              label={tagLabel(station, shown, sets, next, total)}
              spot={spotKey({ kind: "station", index: i })}
              state={stationState(station, sets, next)}
              shared={station.exercises.length > 1}
              style={{ left: stationCenter(i, scale), top: tagTop(i, scale), maxWidth: tagMaxWidth }}
              onActivate={() => walkTo({ kind: "station", index: i })}
            />
          );
        })}
        {choosing?.spot.kind === "garderobe" && (
          <div
            ref={choicesRef}
            className="station-choices absolute flex flex-col items-center gap-2"
            // One row lower than the back row's tags, so it never collides with the last station's.
            style={{ left: slotLeft(lastSlot, list.length, scale) + (SLOT_WIDTH * scale) / 2, top: tagTop(0, scale) + TAG_HEIGHT_PX }}
          >
            <button
              type="button"
              className="station-choice px-box px-outline px-drop flex min-h-hit-min items-center gap-2 px-3 py-1"
              data-camera-target=""
              onClick={() => onChooseFinish?.()}
            >
              <CursorIcon scale={2} />
              {ui["rom.choose.finish"]}
            </button>
          </div>
        )}
        {choiceIndex !== undefined && choiceStation && (
          <div
            ref={choicesRef}
            className="station-choices absolute flex flex-col items-center gap-2"
            style={{ left: stationCenter(choiceIndex, scale), top: tagTop(choiceIndex, scale) + TAG_HEIGHT_PX }}
          >
            {choiceStation.exercises.map((e) => {
              const done = exerciseState(e, sets, next) === "done";
              const name = exerciseName(e.exerciseId);
              return (
                <button
                  key={e.exerciseId}
                  type="button"
                  className="station-choice px-box px-outline px-drop flex min-h-hit-min items-center gap-2 px-3 py-1"
                  aria-label={format(ui[done ? "rom.choose.done" : "rom.choose"], { exercise: name })}
                  data-camera-target=""
                  data-done={done || undefined}
                  onClick={() => onChoose?.(e.exerciseId)}
                >
                  {done ? <CheckIcon scale={2} /> : <CursorIcon scale={2} />}
                  {name}
                </button>
              );
            })}
          </div>
        )}
        {/* The sign is art; the button over it carries the name (as the mock: the sign
            says "Garderobe · ferdig", the control "Garderobe – avslutt økta"). */}
        <span ref={signRef} className="absolute top-2 right-2">
          <span
            className="garderobe-sign px-box px-outline type-pixel-label block min-h-hit-min px-3 py-2 uppercase"
            aria-hidden="true"
          >
            {ui["rom.garderobe.sign"]}
          </span>
          <button
            type="button"
            className="garderobe-button px-box absolute inset-0"
            aria-label={ui["rom.garderobe.name"]}
            data-camera-target=""
            data-spot="garderobe"
            onClick={() => walkTo({ kind: "garderobe" })}
          />
        </span>
      </div>
      {measured && camera > 0 && <div className="room-edge-fade room-edge-fade-start" aria-hidden="true" />}
      {measured && camera < maxCamera(width, viewport) && (
        <div className="room-edge-fade room-edge-fade-end" aria-hidden="true" />
      )}
      {/* The Edge chips are tappable (pointer only): Buddy walks to the nearest station past
          that edge. Not buttons, so they stay out of the tab order and the accessibility tree. */}
      {measured && edges.start > 0 && (
        <span
          className="edge-chip edge-chip-start px-box px-outline absolute flex items-center gap-2 px-3"
          style={{ top: Math.max(8, EDGE_CHIP_ROW * scale - cameraY) }}
          aria-hidden="true"
          onClick={() => walkPastEdge("start")}
        >
          <BackIcon scale={2} />
          {format(ui["rom.edge-chip"], { n: edges.start })}
        </span>
      )}
      {measured && edges.end > 0 && (
        <span
          className="edge-chip edge-chip-end px-box px-outline absolute flex items-center gap-2 px-3"
          style={{ top: Math.max(8, EDGE_CHIP_ROW * scale - cameraY) }}
          aria-hidden="true"
          onClick={() => walkPastEdge("end")}
        >
          {format(ui["rom.edge-chip"], { n: edges.end })}
          <RightIcon scale={2} />
        </span>
      )}
      {floating.joystick && <Joystick state={floating.joystick} />}
    </div>
  );
}
