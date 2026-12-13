// A tiny pixel canvas for the How-To art: stamps (ASCII sprites), rectangles and limbs
// (thick lines with a 1 px outline), in Buddy's palette roles. Pure and deterministic: the
// same code always draws the same frames (authored art, never generated content).

/** Each frame is 40 × 32 art px (240 × 192 CSS px at 6×). */
export const ART_WIDTH = 40;
export const ART_HEIGHT = 32;

/**
 * Palette roles. Buddy's roles use his default fills (`features/hjem/art`), so the User's
 * look recolors them like his own frames; the equipment colors come from the station sprites.
 */
export const ROLE_FILL = {
  o: "#3B2A2F", // outline
  s: "#F6B48C", // skin
  S: "#FFD9BC", // skin highlight
  d: "#DE8F6E", // skin shade
  l: "#EE9C78", // limb
  b: "#FFE6CF", // belly
  r: "#FF8FA0", // cheek
  e: "#FFFFFF", // eye highlight
  h: "#8A5A44", // hair
  H: "#BB835C", // hair highlight
  m: "#5FBF9F", // headband
  M: "#A9E6D2", // headband highlight
  n: "#3F9A80", // headband knot
  f: "#F07E62", // shoe
  F: "#FFF6E8", // shoe sole
  g: "#C9BEB0", // steel
  G: "#8E8273", // steel shade, machine frame
  p: "#36806F", // weight plate
  P: "#4F9790", // weight plate highlight
  y: "#B33B27", // bench pad
  Y: "#E2553C", // bench pad highlight
  k: "#2B1C17", // cable, dumbbell grip
  z: "rgba(59,42,47,.20)", // floor shadow
} as const;

export type Role = keyof typeof ROLE_FILL;

const isRole = (c: string): c is Role => Object.hasOwn(ROLE_FILL, c);

export type Point = readonly [x: number, y: number];

export class Canvas {
  readonly cells: (Role | undefined)[] = new Array(ART_WIDTH * ART_HEIGHT).fill(undefined);

  set(x: number, y: number, role: Role): void {
    if (x < 0 || y < 0 || x >= ART_WIDTH || y >= ART_HEIGHT) return;
    this.cells[y * ART_WIDTH + x] = role;
  }

  rect(x: number, y: number, w: number, h: number, role: Role): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, role);
    return this;
  }

  /** An ASCII sprite with its top-left at (x, y); a space leaves the pixel as it is. */
  stamp(rows: readonly string[], x: number, y: number): this {
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === " ") return;
        if (!isRole(c)) throw new Error(`Unknown art char "${c}"`);
        this.set(x + i, y + j, c);
      }),
    );
    return this;
  }

  /** A straight line drawn with a square brush of `size` px whose top-left follows the line. */
  line(from: Point, to: Point, role: Role, size = 1): this {
    let [x0, y0] = from;
    const [x1, y1] = to;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.rect(x0, y0, size, size, role);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
    return this;
  }

  /** An arm or leg: a `size` px wide polyline in `role` with a 1 px outline round it. */
  limb(points: readonly Point[], role: Role = "l", size = 2): this {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1];
      const [bx, by] = points[i];
      this.line([ax - 1, ay - 1], [bx - 1, by - 1], "o", size + 2);
    }
    for (let i = 1; i < points.length; i++) this.line(points[i - 1], points[i], role, size);
    return this;
  }

  /** Every drawn pixel with its role's default fill. */
  pixels(): { x: number; y: number; fill: string }[] {
    const out: { x: number; y: number; fill: string }[] = [];
    this.cells.forEach((role, i) => {
      if (role) out.push({ x: i % ART_WIDTH, y: Math.floor(i / ART_WIDTH), fill: ROLE_FILL[role] });
    });
    return out;
  }

  /** The frame as ASCII rows ("." for an empty pixel). */
  rows(): string[] {
    const out: string[] = [];
    for (let y = 0; y < ART_HEIGHT; y++) {
      out.push(this.cells.slice(y * ART_WIDTH, (y + 1) * ART_WIDTH).map((c) => c ?? ".").join(""));
    }
    return out;
  }
}
