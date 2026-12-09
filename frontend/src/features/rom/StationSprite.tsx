import type { CSSProperties } from "react";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { cx } from "@/features/kit/cx";
import type { Sprite } from "./art/sprite";

interface StationSpriteProps {
  sprite: Sprite;
  /** Whole-number art scale (3×, or 2× on short screens). */
  scale: number;
  className?: string;
  style?: CSSProperties;
}

/** One piece of room art as pixelated DOM SVG at a whole-number scale. Decorative. */
export function StationSprite({ sprite, scale, className, style }: StationSpriteProps) {
  return (
    <svg
      className={cx("room-sprite absolute block", className)}
      style={style}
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
