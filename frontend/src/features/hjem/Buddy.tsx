import type { CSSProperties } from "react";
import { cx } from "@/features/kit/cx";
import { ArtPaths } from "./art/ArtPaths";
import { BUDDY_BLINK, BUDDY_HEIGHT, BUDDY_IDLE_0, BUDDY_IDLE_1, BUDDY_WIDTH } from "./art/buddy-idle";

/** Hjem draws art at 6× (`spacing.art-dashboard`). */
export const HJEM_SCALE = 6;

interface BuddyProps {
  label: string;
  /** Art pixels per CSS pixel step: 6 on Hjem, 3 (or 2 on short screens) in the Gym Room. */
  scale?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Buddy idle (6× on Hjem): a 2-frame breathe and a blink about every 4 s, as CSS steps
 * over a strip of three frames (open, breathe, blink). Under reduced motion he stays still
 * on the open-eyed frame. One image, named by his Mood ("Buddy, glad").
 */
export function Buddy({ label, scale = HJEM_SCALE, className, style }: BuddyProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cx("buddy overflow-hidden", className)}
      style={{ ...style, width: BUDDY_WIDTH * scale, height: BUDDY_HEIGHT * scale }}
    >
      <svg
        className="buddy-idle block"
        style={{ "--buddy-frame": `${BUDDY_WIDTH * scale}px` } as CSSProperties}
        width={BUDDY_WIDTH * 3 * scale}
        height={BUDDY_HEIGHT * scale}
        viewBox={`0 0 ${BUDDY_WIDTH * 3} ${BUDDY_HEIGHT}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        <ArtPaths paths={BUDDY_IDLE_0} />
        <g transform={`translate(${BUDDY_WIDTH} 0)`}>
          <ArtPaths paths={BUDDY_IDLE_1} />
        </g>
        <g transform={`translate(${BUDDY_WIDTH * 2} 0)`}>
          <ArtPaths paths={BUDDY_BLINK} />
        </g>
      </svg>
    </div>
  );
}
