"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import ui from "@content/ui.nb.json";
import { exerciseName, spriteIdOf } from "@/content";
import { useRoomColors } from "@/data/room-colors";
import { Buddy } from "@/features/hjem/Buddy";
import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { BUDDY_HEART, HEART_HEIGHT, HEART_WIDTH } from "@/features/hjem/art/buddy-heart";
import { roomAttributes } from "@/features/hjem/room-style";
import { BUDDY_HEIGHT, BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import { MoreIcon } from "@/features/kit/icons";
import { REACTION_POSE } from "@/rules/set-reaction";
import type { SessionSnapshot } from "@/rules/session";
import type { LoggedSet } from "@/rules/logging";
import {
  notDoneCount,
  sessionProgress,
  stationCurrentExercise,
  stations,
  stationState,
} from "@/rules/stations";
import { decorSeed, scatterDecor } from "./art/floor-decor";
import { ENTRANCE_DOOR, GARDEROBE } from "./art/room-fixtures";
import { stationSprite } from "./art/sprite";
import { useJoystickSide } from "@/features/app/use-feedback-settings";
import { Joystick } from "./Joystick";
import {
  BASE_ROW,
  decorKeepOut,
  DECOR_FLOOR_BOTTOM,
  DECOR_FLOOR_TOP,
  exercisesPastEdges,
  FLOOR_Y,
  maxCamera,
  roomContentHeight,
  roomWidth,
  slotCount,
  slotLeft,
  slotStandingPoint,
  spriteLeft,
  stationCenter,
  stationFeetRow,
  stationRow,
  stationsInView,
  ROW_DROP,
  SLOT_WIDTH,
  STATION_PITCH,
  tagTop,
  type Spot,
} from "./room-layout";
import { EdgeChips } from "./EdgeChips";
import { RoomBackground, WalkPath } from "./RoomArt";
import { StationChoices } from "./StationChoices";
import { StationSprite } from "./StationSprite";
import { StationTag } from "./StationTag";
import { tagLabel } from "./tag-label";
import { useBuddyWalk, spotKey } from "./use-buddy-walk";
import { useCoarsePointer } from "./use-coarse-pointer";
import { useRoomScale } from "./use-room-scale";
import { useSetReaction } from "./use-set-reaction";
import { XpPop } from "./XpPop";

/** The door's last art row is the scene's dark base row. */
const DOOR_TOP = BASE_ROW - (ENTRANCE_DOOR.height - 1);
/** The Garderobe sprite's art row 32 is the dark base row (its rug lies on the floor). */
const GARDEROBE_TOP = BASE_ROW - 32;
/** Space between the Garderobe sign and the NESTE marker under it, in CSS px. */
const SIGN_MARKER_GAP = 6;
const ROOM_MIN_HEIGHT_PX = 180;

interface RoomViewProps {
  snapshot: SessionSnapshot;
  /** The Session's live Sets: they drive each tag's Exercise and state, NESTE and the Edge chips. */
  sets: readonly LoggedSet[];
  /** The open Logging sheet's station (0-based) and Exercise: that tag shows it. */
  active?: { station: number; exerciseId: string };
  /**
   * Buddy arrived at a station or the Garderobe: once per arrival, at the end of a
   * tap-to-walk or on releasing the Joystick in that slot (never at the door). A station's
   * `index` is 0-based in station order, not the 1-based number on its tag badge.
   */
  onArrive: (spot: Spot) => void;
  /**
   * Buddy leaves where he stands: a walk starts towards `destination` (never a walk to the
   * spot he already stands on), or the Joystick first moves him (`destination` undefined).
   * Under reduced motion it fires just before the instant arrival.
   */
  onLeave?: (destination?: Spot) => void;
  /**
   * Where Buddy stands on load (a 0-based station index; resuming a Session): placed there
   * with the camera on him, without an arrival. Default: the entrance door.
   */
  initialStation?: number;
  /**
   * A station Buddy has arrived at on a phone: a small box per Exercise there under its tag.
   * `focus` grows per arrival (focus moves to the first box).
   */
  choosing?: { spot: Spot; focus: number };
  /** A box picked: open the sheet for that Exercise. */
  onChoose?: (exerciseId: string) => void;
  /** The Garderobe's box ("Avslutt økta") picked. */
  onChooseFinish?: () => void;
  /**
   * A walk asked for from outside the room (a Mini-map square): each new `key` sends Buddy
   * to that station (0-based) by tap-to-walk, as a tap on its art would.
   */
  walkRequest?: { station: number; key: number };
  /** That request was not walked (a finger holds the Joystick), so no arrival follows. */
  onWalkRequestIgnored?: (key: number) => void;
  /** Per station, whether it is in view (the Edge chips' rule); on each change once measured. */
  onViewChange?: (inView: boolean[]) => void;
  /** A logged Set's XP: each new `key` pops "+<xp> XP" over Buddy. */
  xpPop?: { key: number; xp: number };
  /**
   * A Set was logged (committed): each new `key` plays Buddy's reaction, lift → cheer with a
   * heart → sip. Purely visual: it never holds up a write or a tap, a walk ends it, and under
   * reduced motion it is one static cheer frame.
   */
  reaction?: { key: number };
  /** Buddy has a tip (a progression nudge): a "!" Emote bubble over him, a button named `label`. */
  emote?: { label: string; onTap: () => void };
  /**
   * The finish animation (a finish with Sets is saved): Buddy stands on the Garderobe rug and
   * cheers with the golden glow for `FINISH_CHEER_MS`, then walks out through the opening
   * (`FINISH_EXIT_MS`). Under reduced motion he only cheers, on a static frame.
   */
  finishing?: boolean;
}

/**
 * The Gym Room, generated from the Session snapshot: the door and Buddy at the start end,
 * one station per Equipment type in a zig-zag (every second one on a front row further down
 * the floor), and the Garderobe at the far end.
 * DOM, not canvas. When the room is wider than the screen the camera clips it, with an
 * edge fade and an Edge chip; focusing a tag or the Garderobe pans the camera to it.
 *
 * Buddy walks to a station (its tag or art slot), the Garderobe, or past an Edge chip along
 * a drawn path, and on touch screens with the Joystick. Each frame moves him and the camera
 * through refs and transforms. React state changes on start, stop and arrival, and mid-walk
 * only when the camera's move changes the Edge chips or fades.
 */
export function RoomView({
  snapshot,
  sets,
  active,
  onArrive,
  onLeave,
  initialStation,
  choosing,
  onChoose,
  onChooseFinish,
  walkRequest,
  onWalkRequestIgnored,
  onViewChange,
  xpPop,
  reaction,
  emote,
  finishing = false,
}: RoomViewProps) {
  const scale = useRoomScale();
  const roomLook = roomAttributes(useRoomColors());
  const list = useMemo(() => stations(snapshot), [snapshot]);
  const { next, total } = sessionProgress(snapshot, sets);
  // Per station: its not-done Exercises (the Edge chips count them; 0 = done).
  const remaining = list.map((station) => notDoneCount(station, sets));
  const width = roomWidth(list.length, scale);
  // Floor props at seeded-random spots: the same room every time for the same Workout.
  const decor = useMemo(() => {
    const count = list.length;
    const stands = Array.from({ length: count + 2 }, (_, slot) => slotStandingPoint(slot, count, BUDDY_WIDTH));
    return scatterDecor({
      width: roomWidth(count, 1),
      floorTop: DECOR_FLOOR_TOP,
      floorBottom: DECOR_FLOOR_BOTTOM,
      keepOut: decorKeepOut(
        count,
        list.map((s) => stationSprite(spriteIdOf(s.equipmentId)).height),
      ),
      lanes: stands.slice(1).map((to, k) => ({ from: stands[k], to })),
      buddy: { width: BUDDY_WIDTH, height: BUDDY_HEIGHT },
      seed: decorSeed(snapshot.workoutId),
    });
  }, [list, snapshot.workoutId]);
  const lastSlot = slotCount(list.length) - 1;

  const joystick = useCoarsePointer();
  const joystickSide = useJoystickSide();

  const {
    viewportRef,
    worldRef,
    buddyRef,
    viewport,
    camera,
    cameraY,
    path,
    pose,
    exiting,
    facing,
    arrived,
    floating,
    walkTo,
    walkPastEdge,
    handleFocus,
  } = useBuddyWalk({
    list,
    scale,
    width,
    remaining,
    active,
    joystick,
    joystickSide,
    initialStation,
    walkRequest,
    onWalkRequestIgnored,
    onArrive,
    onLeave,
    finishing,
  });

  // Buddy's reaction to a logged Set: a walk, the Joystick or the finish ends it.
  const reactionPhase = useSetReaction(reaction, pose === "walk" || finishing);

  // The Garderobe sign's bottom edge (CSS px in the room): with all done, NESTE sits under it.
  const signRef = useRef<HTMLSpanElement>(null);
  const [signBottom, setSignBottom] = useState(0);
  useLayoutEffect(() => {
    const element = signRef.current;
    if (!element) return;
    const measure = () => setSignBottom(element.offsetTop + element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Arriving at a station on a phone: focus moves to its first box.
  const choicesRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (choosing) choicesRef.current?.querySelector<HTMLElement>("button")?.focus();
  }, [choosing?.focus]); // eslint-disable-line react-hooks/exhaustive-deps -- once per arrival

  const nextIndex = list.findIndex((s) => s.exercises.some((e) => e.number === next));
  const nextSprite = nextIndex >= 0 ? stationSprite(spriteIdOf(list[nextIndex].equipmentId)) : undefined;
  // NESTE over the next Exercise's station (its bottom edge 2 art px above the sprite). With
  // all done, over the Garderobe slot's centre: its top edge under the sign, which covers the
  // wall above the Garderobe (`data-at="garderobe"` hangs it from `top`, see rom.css).
  const marker =
    nextSprite && nextIndex >= 0
      ? { left: stationCenter(nextIndex, scale), top: (stationFeetRow(nextIndex) - nextSprite.height - 2) * scale }
      : next === undefined && list.length > 0
        ? {
            left: slotLeft(lastSlot, list.length, scale) + (SLOT_WIDTH * scale) / 2,
            top: Math.max(GARDEROBE_TOP * scale, signBottom + SIGN_MARKER_GAP),
          }
        : undefined;
  const edges = exercisesPastEdges(remaining, scale, camera, viewport);
  const measured = viewport > 0;
  // The stations in view, for the Mini-map's bracket: reported on each change once measured.
  const inViewKey = measured ? stationsInView(list.length, scale, camera, viewport).join() : "";
  useEffect(() => {
    if (inViewKey) onViewChange?.(inViewKey.split(",").map((v) => v === "true"));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on a change of the set only
  }, [inViewKey]);
  // Same-row neighbours stand two pitches apart.
  const tagMaxWidth = 2 * STATION_PITCH * scale - 24;

  return (
    <div
      ref={viewportRef}
      className="room-viewport relative flex-1 overflow-clip"
      // It may be shorter than its content (a phone with the sheet open): the vertical camera
      // then keeps the machine in use in view.
      style={{ ...roomLook.style, minHeight: Math.min(roomContentHeight(scale), ROOM_MIN_HEIGHT_PX) }}
      data-rim={roomLook["data-rim"]}
      data-walk-target={path?.key}
      data-arrived={arrived}
      data-joystick={joystick ? "" : undefined}
      onFocus={handleFocus}
      {...floating.handlers}
    >
      <div
        ref={worldRef}
        className="room-world absolute top-0 left-0"
        style={{ width, height: `calc(100% + ${cameraY}px)`, transform: `translate(${-camera}px, ${-cameraY}px)` }}
      >
        <RoomBackground width={Math.max(width, viewport)} scale={scale} />
        {decor.map((item, k) => (
          <StationSprite
            key={k}
            sprite={item.sprite}
            scale={scale}
            className="room-decor"
            style={{ left: item.x * scale, top: (item.feet - item.sprite.height) * scale }}
          />
        ))}
        <StationSprite
          sprite={ENTRANCE_DOOR}
          scale={scale}
          style={{ left: spriteLeft(0, list.length, ENTRANCE_DOOR.width, scale), top: DOOR_TOP * scale }}
        />
        {list.map((station, i) => {
          const sprite = stationSprite(spriteIdOf(station.equipmentId));
          return (
            <StationSprite
              key={station.equipmentId}
              sprite={sprite}
              scale={scale}
              station
              style={{
                left: spriteLeft(i + 1, list.length, sprite.width, scale),
                top: (stationFeetRow(i) - sprite.height) * scale,
              }}
            />
          );
        })}
        <StationSprite
          sprite={GARDEROBE}
          scale={scale}
          style={{ left: spriteLeft(lastSlot, list.length, GARDEROBE.width, scale), top: GARDEROBE_TOP * scale }}
        />
        {/* Tap or click a station's art, or the Garderobe's, to walk there; the door slot and
            the floor do nothing. Pointer only: the tags and the Garderobe button are the
            keyboard and screen reader path. */}
        {list.map((_, i) => (
          <div
            key={spotKey({ kind: "station", index: i })}
            className="room-slot-hit absolute"
            style={{
              left: stationCenter(i, scale) - (STATION_PITCH * scale) / 2,
              top: stationRow(i) * FLOOR_Y * scale,
              width: STATION_PITCH * scale,
              height: (stationRow(i) === 0 ? FLOOR_Y : ROW_DROP) * scale,
            }}
            aria-hidden="true"
            onClick={() => walkTo({ kind: "station", index: i })}
          />
        ))}
        <div
          className="room-slot-hit absolute top-0"
          style={{ left: slotLeft(lastSlot, list.length, scale), width: SLOT_WIDTH * scale, height: FLOOR_Y * scale }}
          aria-hidden="true"
          onClick={() => walkTo({ kind: "garderobe" })}
        />
        {path && !finishing && <WalkPath from={path.from} to={path.to} width={Math.max(width, viewport)} scale={scale} />}
        {/* Under Buddy, so he walks in front of it at the Garderobe. */}
        {marker && (
          <div
            className="next-marker px-box px-outline absolute flex items-center gap-2 px-2 py-1"
            style={marker}
            data-at={nextIndex >= 0 ? spotKey({ kind: "station", index: nextIndex }) : "garderobe"}
            aria-hidden="true"
          >
            <span className="type-pixel-label uppercase">{ui["rom.next-marker"]}</span>
            <MoreIcon scale={3} />
          </div>
        )}
        <div ref={buddyRef} className="room-buddy absolute top-0 left-0">
          <Buddy
            label={ui["buddy.a11y.happy"]}
            scale={scale}
            pose={
              finishing
                ? exiting
                  ? "walk"
                  : "cheer"
                : pose === "idle" && reactionPhase
                  ? REACTION_POSE[reactionPhase]
                  : pose
            }
            glow={finishing}
            facing={finishing ? "right" : facing}
            className={exiting ? "buddy-exit" : undefined}
          />
          {xpPop && <XpPop key={xpPop.key} xp={xpPop.xp} />}
          {reactionPhase === "cheer" && !finishing && (
            // The heart over his raised hand: it rises in 8 hard steps over the cheer. Decorative.
            <svg
              key={reaction?.key}
              className="buddy-heart absolute"
              style={{ width: HEART_WIDTH * scale, height: HEART_HEIGHT * scale, "--buddy-art-px": `${scale}px` } as CSSProperties}
              viewBox={`0 0 ${HEART_WIDTH} ${HEART_HEIGHT}`}
              shapeRendering="crispEdges"
              aria-hidden="true"
              focusable="false"
            >
              <ArtPaths paths={BUDDY_HEART} />
            </svg>
          )}
          {emote && !finishing && (
            <button
              type="button"
              aria-label={emote.label}
              onClick={emote.onTap}
              className="room-emote emote-bubble px-box px-outline absolute grid place-items-center"
            >
              <span aria-hidden="true" className="room-emote-mark type-pixel-label">
                !
              </span>
            </button>
          )}
        </div>
        {list.map((station, i) => {
          const shown = stationCurrentExercise(station, sets, active?.station === i ? active.exerciseId : undefined);
          return (
            <StationTag
              key={station.equipmentId}
              number={shown.number}
              exercise={exerciseName(shown.exerciseId)}
              label={tagLabel(station, shown, sets, next, total)}
              spot={spotKey({ kind: "station", index: i })}
              state={stationState(station, sets, next)}
              shared={station.exercises.length > 1}
              style={{ left: stationCenter(i, scale), top: tagTop(i, scale), maxWidth: tagMaxWidth }}
              onActivate={() => walkTo({ kind: "station", index: i })}
            />
          );
        })}
        {choosing && (
          <StationChoices
            choosing={choosing.spot}
            list={list}
            sets={sets}
            next={next}
            scale={scale}
            containerRef={choicesRef}
            onChoose={onChoose}
            onChooseFinish={onChooseFinish}
          />
        )}
        {/* The sign is art; the button over it carries the name (as the mock: the sign
            says "Garderobe · ferdig", the control "Garderobe – avslutt økta"). */}
        <span ref={signRef} className="absolute top-2 right-2">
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
            data-spot="garderobe"
            onClick={() => walkTo({ kind: "garderobe" })}
          />
        </span>
      </div>
      {measured && camera > 0 && <div className="room-edge-fade room-edge-fade-start" aria-hidden="true" />}
      {measured && camera < maxCamera(width, viewport) && (
        <div className="room-edge-fade room-edge-fade-end" aria-hidden="true" />
      )}
      {measured && <EdgeChips edges={edges} scale={scale} cameraY={cameraY} onWalkPast={walkPastEdge} />}
      {floating.joystick && <Joystick state={floating.joystick} />}
    </div>
  );
}
