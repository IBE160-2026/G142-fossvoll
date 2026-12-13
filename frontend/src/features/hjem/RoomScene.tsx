"use client";

import ui from "@content/ui.nb.json";
import { ArtPaths } from "./art/ArtPaths";
import { SCENE_EDGE_TILE, SCENE_EDGE_TILE_WIDTH, SCENE_HEIGHT, SCENE_HJEM, SCENE_WIDTH } from "./art/scene-hjem";
import { HeartIcon } from "@/features/kit/icons";
import { Buddy, HJEM_SCALE } from "./Buddy";
import { useSky } from "./use-sky";

/** Art pixels the room continues past each edge of the art on wide screens. */
const EDGE = 200;
/** Art rows cropped off the top: the 42-row art shows its lower 32 rows (192 px at 6×). */
const CROP_TOP = 10;
const EDGE_PATTERN_ID = "scene-hjem-edge";

/**
 * The Hjem room at 6×, full bleed: the default Kanelhøst room with the window sky for the
 * local time (only the sky colour changes), and idle Buddy in the middle (cheering with hearts after a Streak milestone). Decorative
 * except for Buddy, who is one named image.
 */
export function RoomScene({ cheer = false }: { cheer?: boolean }) {
  const sky = useSky();
  const width = SCENE_WIDTH + 2 * EDGE;
  return (
    <div className="room-scene relative h-scene-dashboard-height overflow-hidden" data-sky={sky}>
      <svg
        className="absolute left-1/2 block max-w-none"
        style={{
          top: -CROP_TOP * HJEM_SCALE,
          marginLeft: -(EDGE + SCENE_WIDTH / 2) * HJEM_SCALE,
        }}
        width={width * HJEM_SCALE}
        height={SCENE_HEIGHT * HJEM_SCALE}
        viewBox={`${-EDGE} 0 ${width} ${SCENE_HEIGHT}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <pattern
            id={EDGE_PATTERN_ID}
            patternUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={SCENE_EDGE_TILE_WIDTH}
            height={SCENE_HEIGHT}
          >
            <ArtPaths paths={SCENE_EDGE_TILE} />
          </pattern>
        </defs>
        <rect x={-EDGE} y={0} width={width} height={SCENE_HEIGHT} fill={`url(#${EDGE_PATTERN_ID})`} />
        <ArtPaths paths={SCENE_HJEM} />
      </svg>
      <Buddy
        label={ui["buddy.a11y.happy"]}
        pose={cheer ? "cheer" : "idle"}
        className="absolute top-[-12px] left-1/2 ml-[-78px]"
      />
      {/* A streak milestone: a few decorative hearts above him (Story 4.4's Emote bubble may replace them). */}
      {cheer && (
        <div aria-hidden="true" data-testid="milestone-hearts" className="absolute top-2 left-1/2 ml-[-60px] flex gap-6 text-notice">
          <HeartIcon scale={4} />
          <HeartIcon scale={5} className="-mt-3" />
          <HeartIcon scale={4} />
        </div>
      )}
    </div>
  );
}
