import type { CSSProperties } from "react";
import { cx } from "@/features/kit/cx";
import { ArtPaths } from "./art/ArtPaths";
import { BUDDY_BLINK, BUDDY_HEIGHT, BUDDY_IDLE_0, BUDDY_IDLE_1, BUDDY_WIDTH } from "./art/buddy-idle";
import { BUDDY_WALK_0, BUDDY_WALK_1 } from "./art/buddy-walk";

/** Hjem draws art at 6× (`spacing.art-dashboard`). */
export const HJEM_SCALE = 6;

interface BuddyProps {
  label: string;
  /** Art pixels per CSS pixel step: 6 on Hjem, 3 (or 2 on short screens) in the Gym Room. */
  scale?: number;
  /** Idle (breathe and blink) or the stepped walk cycle while he moves in the Gym Room. */
  pose?: "idle" | "walk";
  /** The art faces right; facing left mirrors it. */
  facing?: "left" | "right";
  className?: string;
  style?: CSSProperties;
}

/**
 * Buddy (6× on Hjem). Idle: a 2-frame breathe and a blink about every 4 s, as CSS steps
 * over a strip of three frames (open, breathe, blink). Walk: a 2-frame stepped cycle every
 * 0.5 s over a strip of two frames. Under reduced motion he stays still on the first frame.
 * One image, named by his Mood ("Buddy, glad").
 */
export function Buddy({ label, scale = HJEM_SCALE, pose = "idle", facing = "right", className, style }: BuddyProps) {
  const frames = pose === "walk" ? [BUDDY_WALK_0, BUDDY_WALK_1] : [BUDDY_IDLE_0, BUDDY_IDLE_1, BUDDY_BLINK];
  return (
    <div
      role="img"
      aria-label={label}
      className={cx("buddy overflow-hidden", className)}
      data-facing={facing === "left" ? "left" : undefined}
      style={{ ...style, width: BUDDY_WIDTH * scale, height: BUDDY_HEIGHT * scale }}
    >
      <svg
        key={pose}
        className={cx("block", pose === "walk" ? "buddy-walk" : "buddy-idle")}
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
