import type { CSSProperties } from "react";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { cx } from "@/features/kit/cx";
import type { Sprite } from "./art/sprite";

interface StationSpriteProps {
  sprite: Sprite;
  /** Whole-number art scale (3×, or 2× on short screens). */
  scale: number;
  /** A Machine Station sprite: it gets the room's rim (hjem.css). Leave out for the door, the Garderobe and decor. */
  station?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** One piece of room art as pixelated DOM SVG at a whole-number scale. Decorative. */
export function StationSprite({ sprite, scale, station = false, className, style }: StationSpriteProps) {
  return (
    <svg
      className={cx("room-sprite absolute block", station && "station-sprite", className)}
      style={station ? ({ ...style, "--rim-px": `${scale}px` } as CSSProperties) : style}
      width={sprite.width * scale}
      height={sprite.height * scale}
      viewBox={`0 0 ${sprite.width} ${sprite.height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <ArtPaths paths={sprite.paths} />
    </svg>
  );
}
