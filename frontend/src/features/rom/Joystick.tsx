"use client";

import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { JOYSTICK_ART_SIZE, JOYSTICK_BASE, JOYSTICK_KNOB } from "./art/joystick";
import { snapDirection, type ArtPoint } from "./room-layout";

/** The Joystick's size in CSS px (`spacing.joystick`: the 32 px art at 3×). */
export const JOYSTICK_SIZE = 96;
/** How far the held knob leans towards the drag, in art px. */
const KNOB_TRAVEL = 4;

interface JoystickProps {
  /** A finger on the Joystick: it takes over from any tap-to-walk. */
  onPress: () => void;
  /** The drag snapped to 8 directions (a unit vector); `undefined` inside the deadzone. */
  onDirection: (direction: ArtPoint | undefined) => void;
  /** The finger lifted (or the browser cancelled the drag): Buddy stops. */
  onRelease: () => void;
}

const sameDirection = (a: ArtPoint | undefined, b: ArtPoint | undefined) => a?.x === b?.x && a?.y === b?.y;

/**
 * The touch Joystick: the pixel thumbstick (3×, 96 px), bottom-left. Press and drag in
 * 8 directions; release stops. Pointer events with pointer capture, so the drag keeps
 * working when the finger leaves it. Decorative for assistive tech and never focusable:
 * the station tags and click-to-walk are the complete alternative.
 */
export function Joystick({ onPress, onDirection, onRelease }: JoystickProps) {
  const pointer = useRef<number | null>(null);
  const steering = useRef<ArtPoint | undefined>(undefined);
  const [direction, setDirection] = useState<ArtPoint | undefined>(undefined);
  const [held, setHeld] = useState(false);

  const steer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const next = snapDirection(
      event.clientX - (box.left + box.width / 2),
      event.clientY - (box.top + box.height / 2),
    );
    if (sameDirection(steering.current, next)) return;
    steering.current = next;
    setDirection(next);
    onDirection(next);
  };

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    // A finger, or the primary mouse or pen button only.
    if (pointer.current !== null || event.button !== 0) return;
    event.preventDefault();
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld(true);
    onPress();
    steer(event);
  };

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId === pointer.current) steer(event);
  };

  const handleUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    steering.current = undefined;
    setHeld(false);
    setDirection(undefined);
    onRelease();
  };

  const knob = direction
    ? `translate(${Math.round(direction.x * KNOB_TRAVEL)} ${Math.round(direction.y * KNOB_TRAVEL)})`
    : undefined;

  return (
    <div
      className="joystick"
      data-held={held || undefined}
      aria-hidden="true"
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg
        className="room-sprite block"
        width="100%"
        height="100%"
        viewBox={`0 0 ${JOYSTICK_ART_SIZE} ${JOYSTICK_ART_SIZE}`}
        shapeRendering="crispEdges"
        focusable="false"
      >
        <ArtPaths paths={JOYSTICK_BASE} />
        <g className="joystick-knob" transform={knob}>
          <ArtPaths paths={JOYSTICK_KNOB} />
        </g>
      </svg>
    </div>
  );
}
