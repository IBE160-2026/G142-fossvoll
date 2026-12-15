import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent } from "react";
import { reducedMotion } from "@/features/app/feedback";
import { BUDDY_HEIGHT, BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import type { JoystickSide } from "@/rules/device-feedback";
import type { StationExercise } from "@/rules/stations";
import { stationSprite } from "./art/sprite";
import { spriteIdOf } from "@/content";
import { useFloatingJoystick } from "./Joystick";
import {
  ARRIVE_RADIUS,
  cameraToShow,
  cameraYFor,
  clampCamera,
  clampToFloor,
  exercisesPastEdges,
  JOYSTICK_SPEED,
  maxCamera,
  slotStandingPoint,
  spotAtPoint,
  spotSlot,
  stationPastEdge,
  stationsInView,
  walkDuration,
  type ArtPoint,
  type Spot,
} from "./room-layout";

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
/** The finish: Buddy cheers on the rug this long, then walks out through the opening… */
export const FINISH_CHEER_MS = 1200;
/** …for this long. The whole animation stays within 2 s. */
export const FINISH_EXIT_MS = 600;
/** Under reduced motion: a static cheer frame for this short beat, with no walk. */
export const FINISH_STILL_MS = 800;
/** The clock `requestAnimationFrame` stamps its frames with (used in handlers only). */
const clock = () => performance.now();

/** A tap-to-walk in progress: a straight line in art px, timed in ms. */
interface Walk {
  spot: Spot;
  from: ArtPoint;
  to: ArtPoint;
  start: number;
  duration: number;
}

interface BuddyWalkInput {
  /** The Session's stations, in room order. */
  list: readonly { equipmentId: string; exercises: readonly StationExercise[] }[];
  scale: number;
  /** The room's width in CSS px. */
  width: number;
  /** Per station, its not-done Exercises (the Edge chips count them; 0 = done). */
  remaining: readonly number[];
  /** The open Logging sheet's station (0-based) and Exercise (the vertical camera keeps it in view). */
  active?: { station: number; exerciseId: string };
  /** Whether the Joystick is the way to steer (a coarse pointer). */
  joystick: boolean;
  /** Styrespak: the side whose 60 % of the room view starts the Joystick. */
  joystickSide: JoystickSide;
  initialStation?: number;
  walkRequest?: { station: number; key: number };
  onWalkRequestIgnored?: (key: number) => void;
  onArrive: (spot: Spot) => void;
  onLeave?: (destination?: Spot) => void;
  finishing: boolean;
}

/**
 * Buddy's walk, the camera and the Joystick for the Gym Room: tap-to-walk along a drawn path,
 * Joystick steering, the horizontal and vertical camera, the finish's rug stand and exit.
 * Each frame moves Buddy and the camera through refs and transforms; React state changes on
 * start, stop and arrival, and mid-walk only when the camera's move changes the Edge chips
 * or fades. `RoomView` attaches `viewportRef`, `worldRef` and `buddyRef` to its elements.
 */
export function useBuddyWalk({
  list,
  scale,
  width,
  remaining,
  active,
  joystick,
  joystickSide,
  initialStation,
  walkRequest,
  onWalkRequestIgnored,
  onArrive,
  onLeave,
  finishing,
}: BuddyWalkInput) {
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
  const floating = useFloatingJoystick(joystick, joystickSide, {
    onPress: handleJoystickPress,
    onDirection: handleJoystickDirection,
    onRelease: handleJoystickRelease,
  });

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

  return {
    viewportRef,
    worldRef,
    buddyRef,
    viewport,
    camera,
    cameraY,
    path,
    pose,
    exiting,
    facing,
    arrived,
    floating,
    walkTo,
    walkPastEdge,
    handleFocus,
  };
}
