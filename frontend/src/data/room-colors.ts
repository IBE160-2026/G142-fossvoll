import { useLiveQuery } from "dexie-react-hooks";
import { DEFAULT_ROOM, normalizeRoom, type RoomColorsData } from "@/rules/room-colors";
import { db, type RoomColors } from "./db";
import { writeEditable } from "./records";

/** The singleton's id. */
export const ROOM_COLORS_ID = "room-colors";

/**
 * Saves the room's wall and floor (record + outbox entry in one transaction). Saving the
 * colors already stored writes nothing.
 */
export async function saveRoomColors(room: RoomColorsData): Promise<RoomColors> {
  const next = normalizeRoom(room);
  const record = await writeEditable<RoomColors>({
    table: db.roomColors,
    type: "RoomColors",
    id: ROOM_COLORS_ID,
    build: (prev) => {
      if (prev && JSON.stringify(normalizeRoom(prev)) === JSON.stringify(next)) return undefined;
      return next;
    },
  });
  return record!;
}

/** The saved room; the default (Kanelhøst wall and floor) when there is none. */
export async function loadRoomColors(): Promise<RoomColorsData> {
  const row = await db.roomColors.get(ROOM_COLORS_ID);
  return row ? normalizeRoom(row) : DEFAULT_ROOM;
}

/** The last room read in this page visit, so a room that mounts later does not flash the default. */
let lastKnown: RoomColorsData = DEFAULT_ROOM;

/** Live saved room colors. Never throws: an unreadable store shows the default room. */
export function useRoomColors(): RoomColorsData {
  return (
    useLiveQuery(
      async () => {
        try {
          lastKnown = await loadRoomColors();
        } catch {
          // keep the last known room
        }
        return lastKnown;
      },
      [],
      lastKnown,
    ) ?? DEFAULT_ROOM
  );
}
