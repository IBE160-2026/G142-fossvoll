import { cx } from "@/features/kit/cx";
import { ArtPaths } from "./art/ArtPaths";
import { BUDDY_BLINK, BUDDY_HEIGHT, BUDDY_IDLE_0, BUDDY_IDLE_1, BUDDY_WIDTH } from "./art/buddy-idle";

/** Hjem draws art at 6× (`spacing.art-dashboard`). */
export const HJEM_SCALE = 6;

/**
 * Buddy at 6×, idle: a 2-frame breathe and a blink about every 4 s, as CSS steps over a
 * strip of three frames (open, breathe, blink). Under reduced motion he stays still on
 * the open-eyed frame. One image, named by his Mood ("Buddy, glad").
 */
export function Buddy({ label, className }: { label: string; className?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cx("buddy overflow-hidden", className)}
      style={{ width: BUDDY_WIDTH * HJEM_SCALE, height: BUDDY_HEIGHT * HJEM_SCALE }}
    >
      <svg
        className="buddy-idle block"
        width={BUDDY_WIDTH * 3 * HJEM_SCALE}
        height={BUDDY_HEIGHT * HJEM_SCALE}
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
