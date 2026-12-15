// The room art's recolorable fills. The wall and the floor of the Hjem scene, its edge tile and
// the Garderobe use these CSS variables instead of fixed hex values, so one room option
// recolors them all. The variables are set per room by `roomAttributes` (room-style.ts); the
// default, Kanelhøst wall and floor, gives the hex values the art was drawn with.

/** Wall planks: plank and stripe. */
export const WALL = "var(--room-wall)";
export const WALL_STRIPE = "var(--room-wall-stripe)";
/** Wainscot panels: panel and seam. */
export const WAINSCOT = "var(--room-wainscot)";
export const WAINSCOT_SHADE = "var(--room-wainscot-shade)";
/** The four-tone floor ramp. */
export const FLOOR_LIGHT = "var(--room-floor-light)";
export const FLOOR = "var(--room-floor)";
export const FLOOR_SHADOW = "var(--room-floor-shadow)";
export const FLOOR_SEAM = "var(--room-floor-seam)";
