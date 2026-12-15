"use client";

import { useMemo } from "react";
import type { CSSProperties } from "react";
import { useBuddyLook } from "@/data/buddy-look";
import { cx } from "@/features/kit/cx";
import type { BuddyLookData } from "@/rules/buddy-look";
import { ArtPaths } from "./art/ArtPaths";
import { composeBuddyFrames } from "./art/buddy-look-art";
import { BUDDY_HEIGHT, BUDDY_WIDTH } from "./art/buddy-idle";

/** Hjem draws art at 6× (`spacing.art-dashboard`). */
export const HJEM_SCALE = 6;

interface BuddyProps {
  label: string;
  /** A look to draw instead of the saved one (the onboarding preview). */
  look?: BuddyLookData;
  /** Art pixels per CSS pixel step: 6 on Hjem, 3 (or 2 on short screens) in the Gym Room. */
  scale?: number;
  /**
   * Idle (breathe and blink), the stepped walk cycle while he moves in the Gym Room, the
   * 2-frame cheer of a finish (also his wave on Hjem), or the still, seated sad frame. The
   * reaction to a logged Set (Story 7.6) is three more: `lift` (1.2 s), `set-cheer` (the same
   * cheer frames, 0.7 s) and `sip` (the mint bottle, while he rests).
   */
  pose?: "idle" | "walk" | "cheer" | "sad" | "lift" | "set-cheer" | "sip";
  /** The strength glow: a 1 art px `xp` golden outline (a finish with Sets). */
  glow?: boolean;
  /** The art faces right; facing left mirrors it. */
  facing?: "left" | "right";
  className?: string;
  style?: CSSProperties;
}

/**
 * Buddy (6× on Hjem). Idle: a 2-frame breathe and a blink about every 4 s, as CSS steps
 * over a strip of three frames (open, breathe, blink). Walk: a 2-frame stepped cycle every
 * 0.5 s over a strip of two frames. Cheer: two frames, 0.5 s each (≤ 2 Hz). Under reduced
 * motion he stays still on the first frame. The glow draws a 1 art px golden outline round
 * him. Lift 0.6 s a frame, set-cheer 0.35 s, sip 0.8 s: all stepped. One image, named by his Mood ("Buddy, glad"). Drawn in the saved look (`BuddyLook`),
 * the same everywhere, unless a `look` is passed.
 */
export function Buddy({
  label,
  look,
  scale = HJEM_SCALE,
  pose = "idle",
  glow = false,
  facing = "right",
  className,
  style,
}: BuddyProps) {
  const saved = useBuddyLook();
  const art = useMemo(() => composeBuddyFrames(look ?? saved), [look, saved]);
  const frames =
    pose === "walk"
      ? [art.walk0, art.walk1]
      : pose === "cheer" || pose === "set-cheer"
        ? [art.cheer0, art.cheer1]
        : pose === "lift"
          ? [art.lift0, art.lift1]
          : pose === "sip"
            ? [art.sip0, art.sip1]
            : pose === "sad"
              ? [art.sad]
              : [art.idle0, art.idle1, art.blink];
  return (
    <div
      role="img"
      aria-label={label}
      className={cx("buddy overflow-hidden", glow && "buddy-glow", className)}
      data-facing={facing === "left" ? "left" : undefined}
      data-pose={pose}
      style={{ ...style, width: BUDDY_WIDTH * scale, height: BUDDY_HEIGHT * scale, "--buddy-art-px": `${scale}px` } as CSSProperties}
    >
      <svg
        key={pose}
        className={cx("block", `buddy-${pose}`)}
        style={{ "--buddy-frame": `${BUDDY_WIDTH * scale}px` } as CSSProperties}
        width={BUDDY_WIDTH * frames.length * scale}
        height={BUDDY_HEIGHT * scale}
        viewBox={`0 0 ${BUDDY_WIDTH * frames.length} ${BUDDY_HEIGHT}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        {frames.map((paths, i) => (
          <g key={i} transform={i === 0 ? undefined : `translate(${BUDDY_WIDTH * i} 0)`}>
            <ArtPaths paths={paths} />
          </g>
        ))}
      </svg>
    </div>
  );
}
