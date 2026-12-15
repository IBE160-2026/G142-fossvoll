"use client";

import { useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { inJoystickZone, type JoystickSide } from "@/rules/device-feedback";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { JOYSTICK_ART_SIZE, JOYSTICK_BASE, JOYSTICK_KNOB } from "./art/joystick";
import { JOYSTICK_DEADZONE, joystickStrength, snapDirection, type ArtPoint } from "./room-layout";

/** The Joystick's size in CSS px (`spacing.joystick`: the 32 px art at 4×). */
export const JOYSTICK_SIZE = 128;
/** How far the held knob leans towards the drag, in art px. */
const KNOB_TRAVEL = 4;
/** A finger held this long (ms) without moving brings the Joystick up under it. */
export const JOYSTICK_HOLD_MS = 180;

interface FloatingJoystickHandlers {
  /** A finger took the Joystick: it takes over from any tap-to-walk. */
  onPress: () => void;
  /**
   * The drag from where the finger went down, snapped to 8 directions (a unit vector;
   * `undefined` inside the deadzone), and how hard it pushes (0.3–1: further is faster).
   */
  onDirection: (direction: ArtPoint | undefined, strength: number) => void;
  /** The finger lifted (or the browser cancelled the drag): Buddy stops. */
  onRelease: () => void;
}

/** Where the Joystick shows (its centre, CSS px in the room view) and where it points. */
export interface JoystickState {
  x: number;
  y: number;
  direction?: ArtPoint;
}

const sameDirection = (a: ArtPoint | undefined, b: ArtPoint | undefined) => a?.x === b?.x && a?.y === b?.y;

/**
 * The floating touch Joystick's input, for the room view: a finger held still on the floor
 * (or dragged past the deadzone) brings the Joystick up centred under it, so either thumb
 * can steer from wherever it rests. A quick tap stays a tap (the walk-to targets get their
 * click). Touch only; a press on a button (a tag, the Garderobe) or an Edge chip is left alone.
 * Styrespak: only a press in the chosen side's 60 % of the room view starts it; the rest of
 * the view keeps tap-to-walk.
 *
 * Spread the returned handlers on the room view; `joystick` is where to draw it, if shown.
 */
export function useFloatingJoystick(
  enabled: boolean,
  side: JoystickSide,
  { onPress, onDirection, onRelease }: FloatingJoystickHandlers,
) {
  const [joystick, setJoystick] = useState<JoystickState | null>(null);
  const touch = useRef<{ id: number; x: number; y: number; active: boolean; timer: number } | null>(null);
  const steering = useRef<{ direction?: ArtPoint; strength: number }>({ strength: 0 });
  // A drag that steered swallows the click its lift would make.
  const swallowClick = useRef(false);

  const activate = (element: HTMLElement) => {
    const t = touch.current;
    if (!t || t.active) return;
    t.active = true;
    window.clearTimeout(t.timer);
    try {
      element.setPointerCapture(t.id);
    } catch {
      // The pointer is already gone; the lift or cancel ends it.
    }
    const box = element.getBoundingClientRect();
    steering.current = { strength: 0 };
    setJoystick({ x: t.x - box.left, y: t.y - box.top });
    onPress();
  };

  const steer = (event: PointerEvent<HTMLElement>) => {
    const t = touch.current;
    if (!t) return;
    const dx = event.clientX - t.x;
    const dy = event.clientY - t.y;
    const direction = snapDirection(dx, dy);
    const strength = joystickStrength(dx, dy, JOYSTICK_SIZE / 2);
    if (sameDirection(steering.current.direction, direction) && steering.current.strength === strength) return;
    steering.current = { direction, strength };
    setJoystick((j) => j && { ...j, direction });
    onDirection(direction, strength);
  };

  const end = () => {
    const t = touch.current;
    if (!t) return;
    window.clearTimeout(t.timer);
    touch.current = null;
    if (!t.active) return;
    swallowClick.current = true;
    setJoystick(null);
    onRelease();
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    // A new press: a drag's lift usually makes no click, so never swallow the next real one.
    swallowClick.current = false;
    if (!enabled || event.pointerType !== "touch" || touch.current) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, .edge-chip")) return;
    const element = event.currentTarget;
    const box = element.getBoundingClientRect();
    if (!inJoystickZone(event.clientX - box.left, box.width, side)) return;
    touch.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      active: false,
      timer: window.setTimeout(() => activate(element), JOYSTICK_HOLD_MS),
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const t = touch.current;
    if (!t || event.pointerId !== t.id) return;
    if (!t.active) {
      if (Math.hypot(event.clientX - t.x, event.clientY - t.y) < JOYSTICK_DEADZONE) return;
      activate(event.currentTarget);
    }
    steer(event);
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerId === touch.current?.id) end();
  };

  const onClickCapture = (event: MouseEvent<HTMLElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return {
    joystick,
    /** Stops steering without a release (e.g. the Joystick was turned off mid-drag). */
    cancel: () => {
      const t = touch.current;
      if (t) window.clearTimeout(t.timer);
      touch.current = null;
      setJoystick(null);
    },
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onClickCapture,
      onContextMenu: (event: MouseEvent) => {
        if (touch.current?.active) event.preventDefault();
      },
    },
  };
}

/**
 * The Joystick's art (4×, 128 px), centred on where the finger went down, its knob leaning
 * towards the drag. Decorative for assistive tech and never focusable: the station tags and
 * click-to-walk are the complete alternative.
 */
export function Joystick({ state }: { state: JoystickState }) {
  const { x, y, direction } = state;
  const knob = direction
    ? `translate(${Math.round(direction.x * KNOB_TRAVEL)} ${Math.round(direction.y * KNOB_TRAVEL)})`
    : undefined;
  return (
    <div
      className="joystick"
      data-held=""
      aria-hidden="true"
      style={{ left: x - JOYSTICK_SIZE / 2, top: y - JOYSTICK_SIZE / 2 }}
    >
      <svg
        className="room-sprite block"
        width="100%"
        height="100%"
        viewBox={`0 0 ${JOYSTICK_ART_SIZE} ${JOYSTICK_ART_SIZE}`}
        shapeRendering="crispEdges"
        focusable="false"
      >
        <g className="joystick-base">
          <ArtPaths paths={JOYSTICK_BASE} />
        </g>
        <g className="joystick-knob" transform={knob}>
          <ArtPaths paths={JOYSTICK_KNOB} />
        </g>
      </svg>
    </div>
  );
}
