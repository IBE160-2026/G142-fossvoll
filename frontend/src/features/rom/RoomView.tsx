"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FocusEvent } from "react";
import ui from "@content/ui.nb.json";
import { content, format, GENERIC_SPRITE_ID, spriteIdOf } from "@/content";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { SCENE_EDGE_TILE, SCENE_EDGE_TILE_WIDTH, SCENE_HEIGHT } from "@/features/hjem/art/scene-hjem";
import { Buddy } from "@/features/hjem/Buddy";
import { BUDDY_HEIGHT, BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import { BackIcon, MoreIcon, RightIcon } from "@/features/kit/icons";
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
import { ENTRANCE_DOOR, GARDEROBE } from "./art/room-fixtures";
import { stationSprite } from "./art/sprite";
import { Joystick, JOYSTICK_SIZE } from "./Joystick";
import {
  BASE_ROW,
  cameraToShow,
  clampCamera,
  clampToFloor,
  EDGE_CHIP_ROW,
  exercisesPastEdges,
  FLOOR_Y,
  footsteps,
  maxCamera,
  roomContentHeight,
  roomWidth,
  slotCount,
  slotLeft,
  slotStandingPoint,
  spotAtX,
  spotSlot,
  spriteLeft,
  stationCenter,
  stationPastEdge,
  SLOT_WIDTH,
  TILE_Y,
  tagTop,
  walkDuration,
  WALK_SPEED,
  type ArtPoint,
  type Spot,
} from "./room-layout";
import { StationSprite } from "./StationSprite";
import { StationTag } from "./StationTag";
import { useCoarsePointer } from "./use-coarse-pointer";
import { useRoomScale } from "./use-room-scale";

/** The door's last art row is the scene's dark base row. */
const DOOR_TOP = BASE_ROW - (ENTRANCE_DOOR.height - 1);
/** The Garderobe sprite's art row 32 is the dark base row (its rug lies on the floor). */
const GARDEROBE_TOP = BASE_ROW - 32;
/** Space between the Garderobe sign and the NESTE marker under it, in CSS px. */
const SIGN_MARKER_GAP = 6;
/** Floor rows drawn under the scene tile; the viewport clips what it does not need. */
const FLOOR_ROWS = 400;
/** Space kept around a focused tag when the camera pans to it (its focus ring). */
const FOCUS_MARGIN = 16;
/** While the Joystick shows, the start-side margin also clears it (its width plus 16 px). */
const JOYSTICK_MARGIN = JOYSTICK_SIZE + 16;
/** Buddy starts every load at the entrance door. */
const DOOR_SPOT = slotStandingPoint(0, BUDDY_WIDTH);

/**
 * A spot's key for `data-walk-target`, `data-arrived` and the `data-spot` of its tag (or
 * the Garderobe button): "station-<index>" with the 0-based station index (the bench is
 * "station-0", though its tag badge reads 1), or "garderobe".
 */
export const spotKey = (spot: Spot) => (spot.kind === "station" ? `station-${spot.index}` : "garderobe");
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The clock `requestAnimationFrame` stamps its frames with (used in handlers only). */
const clock = () => performance.now();

const LIST = new Intl.ListFormat("nb", { style: "long", type: "conjunction" });
const exerciseName = (id: string) => content.exercises.find((e) => e.id === id)?.name ?? id;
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
  const height = bottom + 2;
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
 * The Gym Room, generated from the Session snapshot: a one-row strip with the door and
 * Buddy at the start end, one station per Equipment type, and the Garderobe at the far end.
 * DOM, not canvas. When the room is wider than the screen the camera clips it, with an
 * edge fade and an Edge chip; focusing a tag or the Garderobe pans the camera to it.
 *
 * Buddy walks to a station (its tag or art slot), the Garderobe, or past an Edge chip along
 * a drawn path, and on touch screens with the Joystick. Each frame moves him and the camera
 * through refs and transforms. React state changes on start, stop and arrival, and mid-walk
 * only when the camera's move changes the Edge chips or fades.
 */
export function RoomView({ snapshot, sets, active, onArrive, onLeave, initialStation }: RoomViewProps) {
  const scale = useRoomScale();
  const list = useMemo(() => stations(snapshot), [snapshot]);
  const { next, total } = sessionProgress(snapshot, sets);
  // Per station: its not-done Exercises (the Edge chips count them; 0 = done).
  const remaining = list.map((station) => notDoneCount(station, sets));
  const width = roomWidth(list.length, scale);
  const lastSlot = slotCount(list.length) - 1;

  const joystick = useCoarsePointer();

  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const buddyRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(0);
  const [cameraTarget, setCameraTarget] = useState(0);
  const camera = clampCamera(cameraTarget, width, viewport);

  // Set on start, stop and arrival: the path, Buddy's pose and facing.
  const [path, setPath] = useState<{ from: ArtPoint; to: ArtPoint; key: string } | null>(null);
  const [pose, setPose] = useState<"idle" | "walk">("idle");
  const [facing, setFacing] = useState<"left" | "right">("right");
  // The last arrival (`data-arrived`), cleared when Buddy moves again: Story 1.7's hook.
  const [arrived, setArrived] = useState<string | undefined>(undefined);

  // Per frame, in refs: Buddy's top-left (art px), the walk or Joystick drive, the camera.
  const position = useRef<ArtPoint>(
    initialStation !== undefined && initialStation >= 0 && initialStation < list.length
      ? slotStandingPoint(initialStation + 1, BUDDY_WIDTH)
      : DOOR_SPOT,
  );
  const walking = useRef<Walk | null>(null);
  const steering = useRef<{ direction?: ArtPoint; moved: boolean } | null>(null);
  const frame = useRef(0);
  const lastFrame = useRef(0);
  const cameraNow = useRef(camera);
  const live = useRef({ scale, width, viewport, count: list.length, remaining, onArrive, onLeave });

  useLayoutEffect(() => {
    live.current = { scale, width, viewport, count: list.length, remaining, onArrive, onLeave };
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

  /** Whether the Edge chips and fades would change between two camera offsets. */
  const chipsChange = (from: number, to: number) => {
    const { scale, width, viewport, remaining } = live.current;
    const a = exercisesPastEdges(remaining, scale, from, viewport);
    const b = exercisesPastEdges(remaining, scale, to, viewport);
    const max = maxCamera(width, viewport);
    return a.start !== b.start || a.end !== b.end || (from > 0) !== (to > 0) || (from < max) !== (to < max);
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
    world.style.transform = `translateX(${-next}px)`;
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
    const left = box.left - world.getBoundingClientRect().left;
    const startMargin = joystick
      ? Math.max(FOCUS_MARGIN, Math.min(FOCUS_MARGIN + JOYSTICK_MARGIN, viewport - box.width - FOCUS_MARGIN))
      : FOCUS_MARGIN;
    setCameraTarget(
      cameraToShow(cameraNow.current, left - startMargin, left + box.width + FOCUS_MARGIN, width, viewport),
    );
  };

  /**
   * Buddy stops: idle pose, no path, the camera state in step with what is drawn. A tag
   * focused while he moved (not panned to then) is brought into view now.
   */
  const settle = () => {
    setPose("idle");
    setPath(null);
    setFollowing(false);
    setCameraTarget(cameraNow.current);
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
      const step = WALK_SPEED * seconds;
      const next = clampToFloor(
        { x: position.current.x + direction.x * step, y: position.current.y + direction.y * step },
        live.current.count,
        BUDDY_WIDTH,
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
   */
  const walkTo = (spot: Spot) => {
    // The Joystick has him while a finger is on it.
    if (steering.current) return;
    const { scale, count } = live.current;
    const from = { ...position.current };
    const to = slotStandingPoint(spotSlot(spot, count), BUDDY_WIDTH);
    const distance = Math.hypot(to.x - from.x, to.y - from.y) * scale;
    if (to.x !== from.x) setFacing(to.x < from.x ? "left" : "right");
    if (distance === 0 || reducedMotion()) {
      walking.current = null;
      position.current = to;
      placeBuddy();
      followBuddy();
      if (distance > 0) live.current.onLeave?.(spot);
      arrive(spot);
      return;
    }
    walking.current = { spot, from, to, start: clock(), duration: walkDuration(distance, scale) * 1000 };
    setArrived(undefined);
    setPath({ from, to, key: spotKey(spot) });
    setPose("walk");
    setFollowing(true);
    runLoop();
    // After the walk is set, so focus moved to the destination does not pan the camera.
    live.current.onLeave?.(spot);
  };

  // ---------- Joystick ----------
  const handleJoystickPress = () => {
    // Touching the Joystick cancels a tap-to-walk and its path.
    walking.current = null;
    steering.current = { moved: false };
    setPath(null);
    setPose("idle");
    setFollowing(true);
  };

  const handleJoystickDirection = (direction: ArtPoint | undefined) => {
    if (!steering.current) return;
    steering.current.direction = direction;
    setPose(direction && !reducedMotion() ? "walk" : "idle");
    if (!direction) return;
    if (direction.x !== 0) setFacing(direction.x < 0 ? "left" : "right");
    runLoop();
  };

  const handleJoystickRelease = () => {
    const moved = steering.current?.moved;
    steering.current = null;
    settle();
    if (!moved) return;
    // A Joystick move arrives at the slot Buddy's centre is in (never the door).
    const spot = spotAtX(position.current.x + BUDDY_WIDTH / 2, live.current.count);
    if (spot) announceArrival(spot);
  };

  // The Joystick went away under a finger (e.g. the viewport crossed 1024 px mid-drag): it
  // never releases, so stop steering here, without an arrival.
  useLayoutEffect(() => {
    if (joystick || !steering.current) return;
    steering.current = null;
    settle();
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
    const measure = () => setViewport(element.clientWidth);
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

  const nextIndex = list.findIndex((s) => s.exercises.some((e) => e.number === next));
  const nextSprite = nextIndex >= 0 ? stationSprite(spriteIdOf(list[nextIndex].equipmentId)) : undefined;
  // NESTE over the next Exercise's station (its bottom edge 2 art px above the sprite). With
  // all done, over the Garderobe slot's centre: its top edge under the sign, which covers the
  // wall above the Garderobe (`data-at="garderobe"` hangs it from `top`, see rom.css).
  const marker =
    nextSprite && nextIndex >= 0
      ? { left: stationCenter(nextIndex, scale), top: (FLOOR_Y - nextSprite.height - 2) * scale }
      : next === undefined && list.length > 0
        ? {
            left: slotLeft(lastSlot, scale) + (SLOT_WIDTH * scale) / 2,
            top: Math.max(GARDEROBE_TOP * scale, signBottom + SIGN_MARKER_GAP),
          }
        : undefined;
  const edges = exercisesPastEdges(remaining, scale, camera, viewport);
  const measured = viewport > 0;
  const tagMaxWidth = 2 * SLOT_WIDTH * scale - 24;

  return (
    <div
      ref={viewportRef}
      className="room-viewport relative flex-1 overflow-clip"
      style={{ minHeight: roomContentHeight(scale) }}
      data-walk-target={path?.key}
      data-arrived={arrived}
      onFocus={handleFocus}
    >
      <div
        ref={worldRef}
        className="room-world absolute top-0 left-0 h-full"
        style={{ width, transform: `translateX(${-camera}px)` }}
      >
        <RoomBackground width={Math.max(width, viewport)} scale={scale} />
        <StationSprite
          sprite={ENTRANCE_DOOR}
          scale={scale}
          style={{ left: spriteLeft(0, ENTRANCE_DOOR.width, scale), top: DOOR_TOP * scale }}
        />
        {list.map((station, i) => {
          const sprite = stationSprite(spriteIdOf(station.equipmentId));
          return (
            <StationSprite
              key={station.equipmentId}
              sprite={sprite}
              scale={scale}
              style={{ left: spriteLeft(i + 1, sprite.width, scale), top: (FLOOR_Y - sprite.height) * scale }}
            />
          );
        })}
        <StationSprite
          sprite={GARDEROBE}
          scale={scale}
          style={{ left: spriteLeft(lastSlot, GARDEROBE.width, scale), top: GARDEROBE_TOP * scale }}
        />
        {/* Tap or click a station's art, or the Garderobe's, to walk there; the door slot and
            the floor do nothing. Pointer only: the tags and the Garderobe button are the
            keyboard and screen reader path. */}
        {[...list.map((_, i) => ({ kind: "station", index: i }) as const), { kind: "garderobe" } as const].map((spot) => (
          <div
            key={spotKey(spot)}
            className="room-slot-hit absolute top-0"
            style={{ left: slotLeft(spotSlot(spot, list.length), scale), width: SLOT_WIDTH * scale, height: FLOOR_Y * scale }}
            aria-hidden="true"
            onClick={() => walkTo(spot)}
          />
        ))}
        {path && <WalkPath from={path.from} to={path.to} width={Math.max(width, viewport)} scale={scale} />}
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
          <Buddy label={ui["buddy.a11y.happy"]} scale={scale} pose={pose} facing={facing} />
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
          style={{ top: EDGE_CHIP_ROW * scale }}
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
          style={{ top: EDGE_CHIP_ROW * scale }}
          aria-hidden="true"
          onClick={() => walkPastEdge("end")}
        >
          {format(ui["rom.edge-chip"], { n: edges.end })}
          <RightIcon scale={2} />
        </span>
      )}
      {joystick && (
        <Joystick
          onPress={handleJoystickPress}
          onDirection={handleJoystickDirection}
          onRelease={handleJoystickRelease}
        />
      )}
    </div>
  );
}
