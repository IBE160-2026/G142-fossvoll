import type { Ref } from "react";
import ui from "@content/ui.nb.json";
import { exerciseName, format } from "@/content";
import { CheckIcon, CursorIcon } from "@/features/kit/icons";
import type { LoggedSet } from "@/rules/logging";
import { exerciseState, type MachineStation } from "@/rules/stations";
import { slotCount, slotLeft, SLOT_WIDTH, stationCenter, tagTop, TAG_HEIGHT_PX, type Spot } from "./room-layout";

/**
 * Buddy arrived at a station or the Garderobe on a phone: a small box per Exercise there under
 * its tag, or the Garderobe's "Avslutt økta" box. `containerRef` is what takes focus on arrival.
 */
export function StationChoices({
  choosing,
  list,
  sets,
  next,
  scale,
  containerRef,
  onChoose,
  onChooseFinish,
}: {
  choosing: Spot;
  list: readonly MachineStation[];
  sets: readonly LoggedSet[];
  next: number | undefined;
  scale: number;
  containerRef: Ref<HTMLDivElement>;
  onChoose?: (exerciseId: string) => void;
  onChooseFinish?: () => void;
}) {
  if (choosing.kind === "garderobe") {
    const lastSlot = slotCount(list.length) - 1;
    return (
      <div
        ref={containerRef}
        className="station-choices absolute flex flex-col items-center gap-2"
        // One row lower than the back row's tags, so it never collides with the last station's.
        style={{ left: slotLeft(lastSlot, list.length, scale) + (SLOT_WIDTH * scale) / 2, top: tagTop(0, scale) + TAG_HEIGHT_PX }}
      >
        <button
          type="button"
          className="station-choice px-box px-outline px-drop flex min-h-hit-min items-center gap-2 px-3 py-1"
          data-camera-target=""
          onClick={() => onChooseFinish?.()}
        >
          <CursorIcon scale={2} />
          {ui["rom.choose.finish"]}
        </button>
      </div>
    );
  }
  const station = list[choosing.index];
  if (!station) return null;
  return (
    <div
      ref={containerRef}
      className="station-choices absolute flex flex-col items-center gap-2"
      style={{ left: stationCenter(choosing.index, scale), top: tagTop(choosing.index, scale) + TAG_HEIGHT_PX }}
    >
      {station.exercises.map((e) => {
        const done = exerciseState(e, sets, next) === "done";
        const name = exerciseName(e.exerciseId);
        return (
          <button
            key={e.exerciseId}
            type="button"
            className="station-choice px-box px-outline px-drop flex min-h-hit-min items-center gap-2 px-3 py-1"
            aria-label={format(ui[done ? "rom.choose.done" : "rom.choose"], { exercise: name })}
            data-camera-target=""
            data-done={done || undefined}
            onClick={() => onChoose?.(e.exerciseId)}
          >
            {done ? <CheckIcon scale={2} /> : <CursorIcon scale={2} />}
            {name}
          </button>
        );
      })}
    </div>
  );
}
