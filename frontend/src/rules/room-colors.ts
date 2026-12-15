// The room's colors: the options the User picks under Buddy → Rommet and the shape of the
// saved `RoomColors`. Pure: no React, no Dexie. Option ids are permanent slugs; they match the
// `room-*-<slug>` tokens in DESIGN.md.

/** The five free plain options; the same set for the wall and for the floor. */
export const ROOM_OPTIONS = ["kanelhost", "pikselstua", "skogshytta", "baerkveld", "nattokt"] as const;
export type RoomOption = (typeof ROOM_OPTIONS)[number];

/** Dark options: when the wall or the floor is one of these, Buddy and the machines get the rim. */
export const DARK_OPTIONS: readonly RoomOption[] = ["skogshytta", "baerkveld", "nattokt"];

/** What is saved as `RoomColors`: wall and floor, chosen independently. */
export interface RoomColorsData {
  wall: RoomOption;
  floor: RoomOption;
}

/** Kanelhøst wall and Kanelhøst floor: the room as it was drawn before Story 7.2. */
export const DEFAULT_ROOM: RoomColorsData = { wall: "kanelhost", floor: "kanelhost" };

function pick<T extends string>(options: readonly T[], value: unknown, fallback: T): T {
  return typeof value === "string" && (options as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** A complete room from anything stored: unknown or missing fields fall back to the default. */
export function normalizeRoom(value: unknown): RoomColorsData {
  const v = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  return {
    wall: pick(ROOM_OPTIONS, v.wall, DEFAULT_ROOM.wall),
    floor: pick(ROOM_OPTIONS, v.floor, DEFAULT_ROOM.floor),
  };
}

/** The Rim rule (DESIGN.md, S4): on whenever the wall or the floor is a dark option. */
export function needsRim(room: RoomColorsData): boolean {
  return DARK_OPTIONS.includes(room.wall) || DARK_OPTIONS.includes(room.floor);
}
