import { ArtPaths } from "@/features/hjem/art/ArtPaths";
import { SCENE_EDGE_TILE, SCENE_EDGE_TILE_WIDTH, SCENE_HEIGHT } from "@/features/hjem/art/scene-hjem";
import { BUDDY_HEIGHT, BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import { footsteps, TILE_Y, type ArtPoint } from "./room-layout";

/** Floor rows drawn under the scene tile; the viewport clips what it does not need. */
const FLOOR_ROWS = 400;

/** The wall and floor: the Hjem scene tile, its plank row repeated above, its floor below. */
export function RoomBackground({ width, scale }: { width: number; scale: number }) {
  return (
    <svg
      className="room-sprite absolute top-0 left-0 block"
      width={width}
      height="100%"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="room-wall" patternUnits="userSpaceOnUse" width={SCENE_EDGE_TILE_WIDTH} height={1}>
          <ArtPaths paths={SCENE_EDGE_TILE} />
        </pattern>
        <pattern
          id="room-tile"
          patternUnits="userSpaceOnUse"
          y={TILE_Y}
          width={SCENE_EDGE_TILE_WIDTH}
          height={SCENE_HEIGHT}
        >
          <ArtPaths paths={SCENE_EDGE_TILE} />
        </pattern>
        {/* The tile's last 6 floor rows (one seam period), repeated downwards. */}
        <pattern
          id="room-floor"
          patternUnits="userSpaceOnUse"
          y={TILE_Y + SCENE_HEIGHT}
          width={SCENE_EDGE_TILE_WIDTH}
          height={6}
        >
          <g transform={`translate(0 ${6 - SCENE_HEIGHT})`}>
            <ArtPaths paths={SCENE_EDGE_TILE} />
          </g>
        </pattern>
      </defs>
      <g transform={`scale(${scale})`}>
        <rect x={0} y={0} width={width / scale} height={TILE_Y} fill="url(#room-wall)" />
        <rect x={0} y={TILE_Y} width={width / scale} height={SCENE_HEIGHT} fill="url(#room-tile)" />
        <rect x={0} y={TILE_Y + SCENE_HEIGHT} width={width / scale} height={FLOOR_ROWS} fill="url(#room-floor)" />
      </g>
    </svg>
  );
}

/** A rectangle in art px as path data. */
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h-${w}z`;

/**
 * One target bracket at the outer corner (x, y), its arms running inwards along (dx, dy):
 * 6 art px arms, a 1 px cream line inside a 1 px ink outline.
 */
function bracket(x: number, y: number, dx: 1 | -1, dy: 1 | -1): { ink: string; cream: string } {
  // Pixel `k` from the outer edge, along each axis.
  const px = (k: number) => (dx > 0 ? x + k : x - 1 - k);
  const py = (k: number) => (dy > 0 ? y + k : y - 1 - k);
  // The rectangle over offsets [x0, x1) × [y0, y1) from the corner.
  const span = (x0: number, x1: number, y0: number, y1: number) =>
    rect(Math.min(px(x0), px(x1 - 1)), Math.min(py(y0), py(y1 - 1)), x1 - x0, y1 - y0);
  return {
    ink: span(0, 6, 0, 3) + span(0, 3, 3, 6),
    cream: span(1, 5, 1, 2) + span(1, 2, 2, 5),
  };
}

/**
 * The walk path (decorative): cream footsteps with an ink outline from Buddy's feet to the
 * target spot, and four corner brackets round the target that blink while it shows.
 */
export function WalkPath({ from, to, width, scale }: { from: ArtPoint; to: ArtPoint; width: number; scale: number }) {
  const feet = (p: ArtPoint) => ({ x: p.x + BUDDY_WIDTH / 2, y: p.y + BUDDY_HEIGHT - 2 });
  const steps = footsteps(feet(from), feet(to));
  const left = to.x - 1;
  const right = to.x + BUDDY_WIDTH + 1;
  const top = to.y - 1;
  const bottom = to.y + BUDDY_HEIGHT + 1;
  const corners = [bracket(left, top, 1, 1), bracket(right, top, -1, 1), bracket(left, bottom, 1, -1), bracket(right, bottom, -1, -1)];
  // Tall enough for footsteps from a lower start (front row → back row) too.
  const height = Math.max(bottom, from.y + BUDDY_HEIGHT + 1) + 2;
  return (
    <svg
      className="walk-path room-sprite absolute top-0 left-0 block"
      width={width}
      height={height * scale}
      viewBox={`0 0 ${width / scale} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path style={{ fill: "var(--walk-path-footstep-outline)" }} d={steps.map((p) => rect(p.x - 2, p.y - 2, 4, 4)).join("")} />
      <path style={{ fill: "var(--walk-path-footstep)" }} d={steps.map((p) => rect(p.x - 1, p.y - 1, 2, 2)).join("")} />
      <g className="walk-path-target animate-px-blink">
        <path style={{ fill: "var(--walk-path-target-bracket-outline)" }} d={corners.map((c) => c.ink).join("")} />
        <path style={{ fill: "var(--walk-path-target-bracket)" }} d={corners.map((c) => c.cream).join("")} />
      </g>
    </svg>
  );
}
