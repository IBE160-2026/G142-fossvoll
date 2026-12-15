import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_ROOM, needsRim, normalizeRoom, ROOM_OPTIONS, type RoomOption } from "./room-colors";

describe("normalizeRoom", () => {
  it("keeps a valid room", () => {
    expect(normalizeRoom({ wall: "nattokt", floor: "pikselstua" })).toEqual({ wall: "nattokt", floor: "pikselstua" });
  });

  it("falls back per field for anything unknown or missing", () => {
    expect(normalizeRoom({ wall: "rosa", floor: "baerkveld" })).toEqual({ wall: "kanelhost", floor: "baerkveld" });
    expect(normalizeRoom(undefined)).toEqual(DEFAULT_ROOM);
    expect(normalizeRoom("x")).toEqual(DEFAULT_ROOM);
    expect(normalizeRoom({ wall: 3 })).toEqual(DEFAULT_ROOM);
  });
});

describe("needsRim", () => {
  it("is off only when both wall and floor are Kanelhøst or Pikselstua", () => {
    const light: RoomOption[] = ["kanelhost", "pikselstua"];
    for (const wall of ROOM_OPTIONS) {
      for (const floor of ROOM_OPTIONS) {
        expect(needsRim({ wall, floor })).toBe(!(light.includes(wall) && light.includes(floor)));
      }
    }
  });
});

// The build check of Story 7.2 (UX-DR43): all 25 wall × floor combinations, from the tokens
// the app ships.
const tokens = readFileSync(join(__dirname, "../styles/tokens.css"), "utf8");
function token(name: string): string {
  const match = new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6})\\b`).exec(tokens);
  if (!match) throw new Error(`No token --color-${name}`);
  return match[1];
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The tones Buddy, the machines and the focus ring sit on: the wall set and the floor ramp. */
const wallTones = (o: RoomOption) => [`room-wall-${o}`, `room-wall-${o}-stripe`, `room-wainscot-${o}`, `room-wainscot-${o}-shade`].map(token);
const floorTones = (o: RoomOption) => ["", "-light", "-shadow", "-seam"].map((s) => token(`room-floor-${o}${s}`));

describe("all 25 wall × floor combinations", () => {
  const outline = token("buddy-outline");
  const rim = token("buddy-rim");
  const ring = token("focus-ring");
  const halo = token("focus-ring-halo");

  for (const wall of ROOM_OPTIONS) {
    for (const floor of ROOM_OPTIONS) {
      it(`${wall} wall, ${floor} floor: Buddy's outline or rim and the focus ring reach 3:1 on every tone`, () => {
        const withRim = needsRim({ wall, floor });
        for (const tone of [...wallTones(wall), ...floorTones(floor)]) {
          const buddy = Math.max(contrast(outline, tone), withRim ? contrast(rim, tone) : 0);
          expect(buddy, `Buddy on ${tone}`).toBeGreaterThanOrEqual(3);
          const focus = Math.max(contrast(ring, tone), contrast(halo, tone));
          expect(focus, `focus ring on ${tone}`).toBeGreaterThanOrEqual(3);
        }
      });
    }
  }
});
