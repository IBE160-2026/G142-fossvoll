import type { CSSProperties } from "react";
import { needsRim, type RoomColorsData } from "@/rules/room-colors";

/**
 * What a room container (Hjem's scene, the Gym Room's viewport) carries for its colors: the
 * `--room-*` variables of the chosen wall and floor (tokens `--color-room-*-<option>`), and
 * `data-rim` while Buddy and the machines get the 1 px cream rim (hjem.css). The room art and
 * the rim read them; nothing outside the room does, so bars, buttons and cards stay Kanelhøst.
 */
export function roomAttributes({ wall, floor }: RoomColorsData): { style: CSSProperties; "data-rim": "on" | "off" } {
  const t = (name: string) => `var(--color-room-${name})`;
  return {
    style: {
      "--room-wall": t(`wall-${wall}`),
      "--room-wall-stripe": t(`wall-${wall}-stripe`),
      "--room-wall-top": t(`wall-top-${wall}`),
      "--room-wall-top-highlight": t(`wall-top-${wall}-highlight`),
      "--room-wainscot": t(`wainscot-${wall}`),
      "--room-wainscot-shade": t(`wainscot-${wall}-shade`),
      "--room-floor-light": t(`floor-${floor}-light`),
      "--room-floor": t(`floor-${floor}`),
      "--room-floor-shadow": t(`floor-${floor}-shadow`),
      "--room-floor-seam": t(`floor-${floor}-seam`),
    } as CSSProperties,
    "data-rim": needsRim({ wall, floor }) ? "on" : "off",
  };
}
