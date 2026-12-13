"use client";

import { useMemo } from "react";
import type { CSSProperties } from "react";
import { useBuddyLook } from "@/data/buddy-look";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { ART_HEIGHT, ART_WIDTH, howToFrames } from "./how-to-art";

/** How-To art is drawn at 6× (`how-to-view.buddy-scale`). */
export const HOW_TO_SCALE = 6;

/**
 * Buddy doing an Exercise: its frames side by side in one SVG strip, stepped through by CSS
 * (0.8 s per frame, never tweened), looping. In the User's Buddy look. Under reduced motion
 * it stays on the first frame, the start position. One image, named by `label`.
 */
export function HowToAnimation({ animationId, label }: { animationId: string; label: string }) {
  const look = useBuddyLook();
  const frames = useMemo(() => howToFrames(animationId, look), [animationId, look]);
  if (!frames) return null;
  const width = ART_WIDTH * HOW_TO_SCALE;
  return (
    <div
      role="img"
      aria-label={label}
      className="how-to-art overflow-hidden"
      data-animation={animationId}
      style={{ width, height: ART_HEIGHT * HOW_TO_SCALE }}
    >
      <svg
        className="how-to-loop block"
        style={{ "--how-to-frame": `${width}px` } as CSSProperties}
        width={width * frames.length}
        height={ART_HEIGHT * HOW_TO_SCALE}
        viewBox={`0 0 ${ART_WIDTH * frames.length} ${ART_HEIGHT}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        {frames.map((paths, i) => (
          <g key={i} transform={i === 0 ? undefined : `translate(${ART_WIDTH * i} 0)`}>
            <ArtPaths paths={paths} />
          </g>
        ))}
      </svg>
    </div>
  );
}
