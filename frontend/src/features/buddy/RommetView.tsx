"use client";

import { useEffect, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { loadRoomColors, saveRoomColors } from "@/data/room-colors";
import { RoomScene } from "@/features/hjem/RoomScene";
import { RpgBox } from "@/features/kit/RpgBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { Swatch } from "@/features/kit/Swatch";
import { SwatchGroup } from "@/features/kit/SwatchGroup";
import { ROOM_OPTIONS, type RoomColorsData, type RoomOption } from "@/rules/room-colors";
import { createPickSaver } from "./pick-saver";
import { PremiumSwatches } from "./PremiumSwatches";
import { PREMIUM_FLOORS, PREMIUM_FURNITURE, PREMIUM_WALLS } from "./premium-items";

type OptionKey = keyof typeof ui;
const optionName = (id: RoomOption) => ui[`rommet.option.${id}` as OptionKey] as string;
const token = (name: string) => `var(--color-room-${name})`;

/** What a wall option looks like on its Swatch: the wall and its wainscot. */
const wallColors = (id: RoomOption) => [token(`wall-${id}`), token(`wainscot-${id}`)];
/** What a floor option looks like on its Swatch: light, base and shadow of the ramp. */
const floorColors = (id: RoomOption) => [token(`floor-${id}-light`), token(`floor-${id}`), token(`floor-${id}-shadow`)];

/**
 * Buddy → Rommet: a live preview of Buddy in the room and the free wall and floor Swatches,
 * chosen independently. Every tap shows at once and saves `RoomColors` (no draft, no save
 * button); the Hjem room and the Gym Room read the same row. The picks wait for the saved
 * colors, so the default room never flashes by. Premium patterns and furniture only open the
 * Premium view.
 */
export function RommetView() {
  const announce = useStatus();
  const [room, setRoom] = useState<RoomColorsData | null>(null);
  const saver = useRef<ReturnType<typeof createPickSaver<RoomColorsData>> | null>(null);

  useEffect(() => {
    let alive = true;
    loadRoomColors()
      .then((initial) => {
        if (!alive) return;
        saver.current = createPickSaver({
          initial,
          save: saveRoomColors,
          onChange: setRoom,
          onFail: () => announce(ui["rommet.failed"]),
        });
        setRoom(initial);
      })
      .catch((cause: unknown) => console.error("RepRoute: could not read the room colors", cause));
    return () => {
      alive = false;
    };
  }, [announce]);

  const group = (kind: "wall" | "floor", visual: (id: RoomOption) => string[], premium: readonly string[]) => {
    const legend = ui[`rommet.legend.${kind}`];
    return (
      <SwatchGroup legend={legend}>
        {ROOM_OPTIONS.map((id) => (
          <Swatch
            key={id}
            group={legend}
            name={optionName(id)}
            selected={room?.[kind] === id}
            onSelect={() => saver.current?.pick({ [kind]: id })}
            colors={visual(id)}
          />
        ))}
        <PremiumSwatches group={legend} ids={premium} />
      </SwatchGroup>
    );
  };

  return (
    <>
      <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {ui["screen.rommet.title"]}
        </h1>
      </RpgBox>
      {room && (
        <>
          {/* Full bleed, as on the Buddy tab; the preview shows the pick before it is saved. */}
          <div className="-mx-gutter-mobile tablet:mx-0" data-testid="room-preview">
            <RoomScene mood="happy" room={room} />
          </div>
          {group("wall", wallColors, PREMIUM_WALLS)}
          {group("floor", floorColors, PREMIUM_FLOORS)}
          <SwatchGroup legend={ui["rommet.legend.furniture"]}>
            <PremiumSwatches group={ui["rommet.legend.furniture"]} ids={PREMIUM_FURNITURE} />
          </SwatchGroup>
        </>
      )}
    </>
  );
}
