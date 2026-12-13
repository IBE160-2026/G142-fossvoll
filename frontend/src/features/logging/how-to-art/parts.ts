// Buddy's side-view parts for the How-To art (facing right) and the equipment pieces.
import { Canvas, type Point } from "./canvas";

/** Head, 13 × 11, facing right: hair, headband (knot at the back), eye, cheek. */
export const HEAD = [
  "   ooooooo   ",
  "  ohhhHHHho  ",
  " ohhhhhhhhhho",
  "onmmmmmmmMMMo",
  "ohsssssssSSso",
  "ohssssssssoso",
  "ohssssssssoso",
  "odsssssssrrso",
  "odssssssssssoo",
  " oddssssssso ",
  "  ooooooooo  ",
] as const;

/** Torso, 8 × 8: shaded back on the left, belly at the front. */
export const TORSO = [
  "oooooooo",
  "osssssbo",
  "ossssbbo",
  "odsssbbo",
  "odsssbbo",
  "odsssbbo",
  "oddssbbo",
  "oooooooo",
] as const;

/** A shoe, 5 × 3, toe to the right. */
export const SHOE = [
  "oooo ",
  "offfo",
  "oFFFo",
] as const;

/** A weight plate seen end-on, 7 × 7, with the bar's end in the middle. */
export const PLATE = [
  "  ooo  ",
  " oPPPo ",
  "oPppppo",
  "oPpggpo",
  "oppggpo",
  " opppo ",
  "  ooo  ",
] as const;

/** A dumbbell seen end-on, 5 × 5. */
export const DUMBBELL = [
  " ooo ",
  "oPPpo",
  "oPkpo",
  "oppp0",
  " ooo ",
].map((r) => r.replace("0", "o"));

/** Rotates ASCII rows a quarter turn anticlockwise (a right-facing part then faces up). */
export function rotateLeft(rows: readonly string[]): string[] {
  const width = Math.max(...rows.map((r) => r.length));
  const padded = rows.map((r) => r.padEnd(width, " "));
  const out: string[] = [];
  for (let x = width - 1; x >= 0; x--) out.push(padded.map((r) => r[x]).join(""));
  return out;
}

/** Floor shadow under the figure, on row 30. */
export function shadow(c: Canvas, x: number, w: number): void {
  c.rect(x, 30, w, 1, "z");
}

/** Head on top of a torso whose top-left is (tx, ty); `lean` shifts the head forward. */
export function headAndTorso(c: Canvas, tx: number, ty: number, lean = 0): void {
  c.stamp(TORSO, tx, ty);
  c.stamp(HEAD, tx - 3 + lean, ty - 10);
}

/** A leg from the hip through the knee to the ankle, with the shoe under the ankle. */
export function leg(c: Canvas, hip: Point, knee: Point, ankle: Point): void {
  c.limb([hip, knee, ankle]);
  c.stamp(SHOE, ankle[0] - 1, ankle[1] + 1);
}
