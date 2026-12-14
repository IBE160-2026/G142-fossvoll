"use client";

import ui from "@content/ui.nb.json";
import { ArtPaths } from "./art/ArtPaths";
import { SCENE_EDGE_TILE, SCENE_EDGE_TILE_WIDTH, SCENE_HEIGHT, SCENE_HJEM, SCENE_WIDTH } from "./art/scene-hjem";
import { useRoomColors } from "@/data/room-colors";
import type { Mood } from "@/rules/mood";
import type { RoomColorsData } from "@/rules/room-colors";
import { Buddy, HJEM_SCALE } from "./Buddy";
import { EmoteBubble } from "./EmoteBubble";
import { roomAttributes } from "./room-style";
import { useSky } from "./use-sky";

/** Art pixels the room continues past each edge of the art on wide screens. */
const EDGE = 200;
/** Art rows cropped off the top: the 42-row art shows its lower 32 rows (192 px at 6×). */
const CROP_TOP = 10;
const EDGE_PATTERN_ID = "scene-hjem-edge";

interface RoomSceneProps {
  mood: Mood;
  /** The Emote bubble's message (its name); empty while the greeting is not ready. Leave out for a room without a bubble (the Buddy tab). */
  emoteMessage?: string;
  onEmoteTap?: () => void;
  /** The colors to draw instead of the saved ones (the live preview under Buddy → Rommet). */
  room?: RoomColorsData;
}

/**
 * The Hjem room at 6×, full bleed: the saved wall and floor (Kanelhøst by default) with the window
 * sky for the local time (only the sky colour changes), and Buddy in the middle: waving when happy, seated
 * with half-closed eyes when sad, with his Emote bubble above him (the room never changes with Mood). Decorative
 * except for Buddy, who is one named image.
 */
export function RoomScene({ mood, emoteMessage, onEmoteTap, room }: RoomSceneProps) {
  const sky = useSky();
  const saved = useRoomColors();
  const look = roomAttributes(room ?? saved);
  const width = SCENE_WIDTH + 2 * EDGE;
  return (
    <div
      className="room-scene relative h-scene-dashboard-height overflow-hidden"
      data-sky={sky}
      data-rim={look["data-rim"]}
      style={look.style}
    >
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
        label={mood === "sad" ? ui["buddy.a11y.sad"] : ui["buddy.a11y.happy"]}
        pose={mood === "sad" ? "sad" : "cheer"}
        className="absolute top-[-12px] left-1/2 ml-[-78px]"
      />
      {emoteMessage && onEmoteTap && <EmoteBubble mood={mood} message={emoteMessage} onTap={onEmoteTap} />}
    </div>
  );
}
