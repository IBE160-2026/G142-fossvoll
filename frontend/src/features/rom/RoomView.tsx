"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FocusEvent } from "react";
import ui from "@content/ui.nb.json";
import { content, format, GENERIC_SPRITE_ID, spriteIdOf } from "@/content";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { SCENE_EDGE_TILE, SCENE_EDGE_TILE_WIDTH, SCENE_HEIGHT } from "@/features/hjem/art/scene-hjem";
import { Buddy } from "@/features/hjem/Buddy";
import { BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import { BackIcon, MoreIcon, RightIcon } from "@/features/kit/icons";
import type { SessionSnapshot } from "@/rules/session";
import { sessionProgress, stationCurrentExercise, stations, type MachineStation } from "@/rules/stations";
import { ENTRANCE_DOOR, GARDEROBE } from "./art/room-fixtures";
import { stationSprite } from "./art/sprite";
import {
  BASE_ROW,
  BUDDY_TOP,
  cameraToShow,
  clampCamera,
  EDGE_CHIP_ROW,
  exercisesPastEdges,
  FLOOR_Y,
  maxCamera,
  roomContentHeight,
  roomWidth,
  slotCount,
  spriteLeft,
  stationCenter,
  SLOT_WIDTH,
  TILE_Y,
  tagTop,
} from "./room-layout";
import { StationSprite } from "./StationSprite";
import { StationTag } from "./StationTag";
import { useRoomScale } from "./use-room-scale";

/** The door's last art row is the scene's dark base row. */
const DOOR_TOP = BASE_ROW - (ENTRANCE_DOOR.height - 1);
/** The Garderobe sprite's art row 32 is the dark base row (its rug lies on the floor). */
const GARDEROBE_TOP = BASE_ROW - 32;
/** Floor rows drawn under the scene tile; the viewport clips what it does not need. */
const FLOOR_ROWS = 400;
/** Space kept around a focused tag when the camera pans to it (its focus ring). */
const FOCUS_MARGIN = 16;

const LIST = new Intl.ListFormat("nb", { style: "long", type: "conjunction" });
const exerciseName = (id: string) => content.exercises.find((e) => e.id === id)?.name ?? id;
const equipmentName = (id: string) =>
  content.equipment.find((e) => e.id === id)?.name ??
  content.sprites.find((s) => s.id === GENERIC_SPRITE_ID)?.name ??
  id;

/**
 * A tag's accessible name: "Benkpress, øvelse 1 av 6, neste" on the NESTE station,
 * "Nedtrekk, øvelse 5 av 6" elsewhere; a shared station adds its Equipment and its other
 * Exercises ("Knebøystativ, også Skulderpress").
 */
function tagLabel(station: MachineStation, next: number | undefined, total: number): string {
  const shown = stationCurrentExercise(station);
  let label = format(ui["rom.tag.name"], { exercise: exerciseName(shown.exerciseId), n: shown.number, total });
  if (station.exercises.some((e) => e.number === next)) label = format(ui["rom.tag.next"], { name: label });
  const others = station.exercises.filter((e) => e !== shown).map((e) => exerciseName(e.exerciseId));
  if (others.length > 0) {
    label = format(ui["rom.tag.shared"], {
      name: label,
      equipment: equipmentName(station.equipmentId),
      others: LIST.format(others),
    });
  }
  return label;
}

/** The wall and floor: the Hjem scene tile, its plank row repeated above, its floor below. */
function RoomBackground({ width, scale }: { width: number; scale: number }) {
  return (
    <svg
      className="room-sprite absolute top-0 left-0 block"
      width={width}
      height="100%"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="room-wall" patternUnits="userSpaceOnUse" width={SCENE_EDGE_TILE_WIDTH} height={1}>
          <ArtPaths paths={SCENE_EDGE_TILE} />
        </pattern>
        <pattern
          id="room-tile"
          patternUnits="userSpaceOnUse"
          y={TILE_Y}
          width={SCENE_EDGE_TILE_WIDTH}
          height={SCENE_HEIGHT}
        >
          <ArtPaths paths={SCENE_EDGE_TILE} />
        </pattern>
        {/* The tile's last 6 floor rows (one seam period), repeated downwards. */}
        <pattern
          id="room-floor"
          patternUnits="userSpaceOnUse"
          y={TILE_Y + SCENE_HEIGHT}
          width={SCENE_EDGE_TILE_WIDTH}
          height={6}
        >
          <g transform={`translate(0 ${6 - SCENE_HEIGHT})`}>
            <ArtPaths paths={SCENE_EDGE_TILE} />
          </g>
        </pattern>
      </defs>
      <g transform={`scale(${scale})`}>
        <rect x={0} y={0} width={width / scale} height={TILE_Y} fill="url(#room-wall)" />
        <rect x={0} y={TILE_Y} width={width / scale} height={SCENE_HEIGHT} fill="url(#room-tile)" />
        <rect x={0} y={TILE_Y + SCENE_HEIGHT} width={width / scale} height={FLOOR_ROWS} fill="url(#room-floor)" />
      </g>
    </svg>
  );
}

interface RoomViewProps {
  snapshot: SessionSnapshot;
  /** The Garderobe button: in Story 1.5 it asks whether to finish without logging. */
  onGarderobe: () => void;
}

/**
 * The Gym Room, generated from the Session snapshot: a one-row strip with the door and
 * Buddy at the start end, one station per Equipment type, and the Garderobe at the far end.
 * DOM, not canvas. When the room is wider than the screen the camera clips it, with an
 * edge fade and an Edge chip; focusing a tag or the Garderobe pans the camera to it.
 */
export function RoomView({ snapshot, onGarderobe }: RoomViewProps) {
  const scale = useRoomScale();
  const list = useMemo(() => stations(snapshot), [snapshot]);
  const { next, total } = sessionProgress(snapshot);
  const width = roomWidth(list.length, scale);
  const lastSlot = slotCount(list.length) - 1;

  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(0);
  const [cameraTarget, setCameraTarget] = useState(0);
  const camera = clampCamera(cameraTarget, width, viewport);

  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const measure = () => setViewport(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Focus (keyboard or tap) on a tag or the Garderobe brings it into view.
  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-camera-target]");
    const world = worldRef.current;
    if (!target || !world) return;
    const box = target.getBoundingClientRect();
    const left = box.left - world.getBoundingClientRect().left;
    setCameraTarget(
      cameraToShow(camera, left - FOCUS_MARGIN, left + box.width + FOCUS_MARGIN, width, viewport),
    );
  };

  const nextIndex = list.findIndex((s) => s.exercises.some((e) => e.number === next));
  const nextSprite = nextIndex >= 0 ? stationSprite(spriteIdOf(list[nextIndex].equipmentId)) : undefined;
  const edges = exercisesPastEdges(
    list.map((s) => s.exercises.length),
    scale,
    camera,
    viewport,
  );
  const measured = viewport > 0;
  const tagMaxWidth = 2 * SLOT_WIDTH * scale - 24;

  return (
    <div
      ref={viewportRef}
      className="room-viewport relative flex-1 overflow-clip"
      style={{ minHeight: roomContentHeight(scale) }}
      onFocus={handleFocus}
    >
      <div
        ref={worldRef}
        className="room-world absolute top-0 left-0 h-full"
        style={{ width, transform: `translateX(${-camera}px)` }}
      >
        <RoomBackground width={Math.max(width, viewport)} scale={scale} />
        <StationSprite
          sprite={ENTRANCE_DOOR}
          scale={scale}
          style={{ left: spriteLeft(0, ENTRANCE_DOOR.width, scale), top: DOOR_TOP * scale }}
        />
        {list.map((station, i) => {
          const sprite = stationSprite(spriteIdOf(station.equipmentId));
          return (
            <StationSprite
              key={station.equipmentId}
              sprite={sprite}
              scale={scale}
              style={{ left: spriteLeft(i + 1, sprite.width, scale), top: (FLOOR_Y - sprite.height) * scale }}
            />
          );
        })}
        <StationSprite
          sprite={GARDEROBE}
          scale={scale}
          style={{ left: spriteLeft(lastSlot, GARDEROBE.width, scale), top: GARDEROBE_TOP * scale }}
        />
        <Buddy
          label={ui["buddy.a11y.happy"]}
          scale={scale}
          className="absolute"
          style={{
            left: spriteLeft(0, BUDDY_WIDTH, scale),
            top: BUDDY_TOP * scale,
          }}
        />
        {nextSprite && (
          <div
            className="next-marker px-box px-outline absolute flex items-center gap-2 px-2 py-1"
            style={{ left: stationCenter(nextIndex, scale), top: (FLOOR_Y - nextSprite.height - 2) * scale }}
            aria-hidden="true"
          >
            <span className="type-pixel-label uppercase">{ui["rom.next-marker"]}</span>
            <MoreIcon scale={3} />
          </div>
        )}
        {list.map((station, i) => {
          const shown = stationCurrentExercise(station);
          return (
            <StationTag
              key={station.equipmentId}
              number={shown.number}
              exercise={exerciseName(shown.exerciseId)}
              label={tagLabel(station, next, total)}
              next={i === nextIndex}
              shared={station.exercises.length > 1}
              style={{ left: stationCenter(i, scale), top: tagTop(i, scale), maxWidth: tagMaxWidth }}
            />
          );
        })}
        {/* The sign is art; the button over it carries the name (as the mock: the sign
            says "Garderobe · ferdig", the control "Garderobe – avslutt økta"). */}
        <span className="absolute top-2 right-2">
          <span
            className="garderobe-sign px-box px-outline type-pixel-label block min-h-hit-min px-3 py-2 uppercase"
            aria-hidden="true"
          >
            {ui["rom.garderobe.sign"]}
          </span>
          <button
            type="button"
            className="garderobe-button px-box absolute inset-0"
            aria-label={ui["rom.garderobe.name"]}
            data-camera-target=""
            onClick={onGarderobe}
          />
        </span>
      </div>
      {measured && camera > 0 && <div className="room-edge-fade room-edge-fade-start" aria-hidden="true" />}
      {measured && camera < maxCamera(width, viewport) && (
        <div className="room-edge-fade room-edge-fade-end" aria-hidden="true" />
      )}
      {measured && edges.start > 0 && (
        <span
          className="edge-chip edge-chip-start px-box px-outline absolute flex items-center gap-2 px-3"
          style={{ top: EDGE_CHIP_ROW * scale }}
          aria-hidden="true"
        >
          <BackIcon scale={2} />
          {format(ui["rom.edge-chip"], { n: edges.start })}
        </span>
      )}
      {measured && edges.end > 0 && (
        <span
          className="edge-chip edge-chip-end px-box px-outline absolute flex items-center gap-2 px-3"
          style={{ top: EDGE_CHIP_ROW * scale }}
          aria-hidden="true"
        >
          {format(ui["rom.edge-chip"], { n: edges.end })}
          <RightIcon scale={2} />
        </span>
      )}
    </div>
  );
}
