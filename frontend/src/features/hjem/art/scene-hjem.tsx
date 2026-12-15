// GENERATED from the UX mockup key-hjem.html, symbol `scene-hjem` (63 x 42 art px): the
// default Kanelhøst room for Hjem. Path data in art pixels, drawn with crisp edges.
// Story 7.2: the wall, wainscot and floor fills are the `room-palette` variables, so the room
// can be recolored; the rug's mustard stripe (row 38) keeps its own colour.
// The window pixels of the sky colour (#BCD9E0) use `var(--room-scene-sky)` instead, so the
// sky follows local time; the water bottle keeps its own light blue.
import type { ArtPath } from "./ArtPaths";
import { FLOOR, FLOOR_LIGHT, FLOOR_SEAM, FLOOR_SHADOW, WAINSCOT, WAINSCOT_SHADE, WALL, WALL_STRIPE } from "./room-palette";

/** Fill that resolves to the current window sky (day, evening or night). */
export const SKY = "var(--room-scene-sky)";

export const SCENE_WIDTH = 63;
export const SCENE_HEIGHT = 42;

export const SCENE_HJEM: readonly ArtPath[] = [
  { fill: WALL_STRIPE, d: "M0 0h2v21h-2zM8 0h2v4h-2zM16 0h2v4h-2zM24 0h2v21h-2zM32 0h2v21h-2zM40 0h2v21h-2zM48 6h1v1h-1zM48 0h2v6h-2zM56 0h2v6h-2z" },
  { fill: WALL, d: "M2 4h1v2h-1zM2 0h6v4h-6zM10 0h6v4h-6zM18 0h6v4h-6zM23 4h1v2h-1zM26 0h6v21h-6zM34 0h6v21h-6zM42 0h6v21h-6zM50 0h6v6h-6zM58 0h5v6h-5zM61 6h2v1h-2zM62 7h1v14h-1z" },
  { fill: "#2B1C17", d: "M2 6h1v15h-1zM3 4h20v2h-20zM5 6h1v14h-1zM5 20h16v1h-16zM19 38h1v2h-1zM20 6h1v14h-1zM20 37h2v1h-2zM20 40h2v1h-2zM22 36h3v1h-3zM22 41h18v1h-18zM23 6h1v15h-1zM25 35h12v1h-12zM37 36h3v1h-3zM40 37h2v1h-2zM40 40h2v1h-2zM42 38h1v2h-1zM46 32h1v6h-1zM47 30h1v1h-1zM47 31h5v1h-5zM47 38h5v1h-5zM48 8h1v12h-1zM48 7h2v1h-2zM48 20h2v1h-2zM48 29h3v1h-3zM49 6h12v1h-12zM51 30h1v1h-1zM52 32h1v6h-1zM60 7h2v1h-2zM60 20h2v1h-2zM61 8h1v12h-1z" },
  { fill: "#8CC5BE", d: "M3 6h1v15h-1zM21 6h1v15h-1z" },
  { fill: "#4F9790", d: "M4 6h1v15h-1zM22 6h1v15h-1z" },
  { fill: "#FFF4E4", d: "M0 21h63v1h-63zM6 6h14v1h-14zM6 12h14v2h-14zM6 19h14v1h-14zM12 7h2v5h-2zM12 14h2v5h-2z" },
  { fill: "#EAF3F4", d: "M6 8h1v4h-1zM6 14h1v4h-1zM6 7h6v1h-6zM14 7h5v1h-5zM47 32h1v2h-1zM47 36h1v1h-1zM51 32h1v2h-1zM51 36h1v1h-1z" },
  { fill: "#93BBC8", d: "M6 18h6v1h-6zM14 18h6v1h-6zM19 7h1v5h-1zM19 14h1v4h-1z" },
  { fill: "#FFE38E", d: "M49 8h1v12h-1zM50 7h10v1h-10z" },
  { fill: SKY, d: "M7 8h5v4h-5zM7 14h5v4h-5zM14 8h1v1h-1zM14 11h1v1h-1zM14 14h5v4h-5zM17 8h2v1h-2zM17 11h2v1h-2zM18 9h1v2h-1z" },
  { fill: "#BCD9E0", d: "M47 37h5v1h-5zM48 32h3v2h-3zM48 36h3v1h-3z" },
  { fill: "#C88E17", d: "M14 9h1v2h-1zM15 8h2v1h-2zM15 11h2v1h-2zM17 9h1v2h-1zM50 20h10v1h-10zM52 19h6v1h-6zM60 8h1v12h-1z" },
  { fill: "#F6C13C", d: "M15 9h2v2h-2zM50 11h1v2h-1zM50 18h1v1h-1zM50 10h2v1h-2zM50 13h2v1h-2zM50 19h2v1h-2zM50 14h3v1h-3zM50 15h4v1h-4zM50 8h10v2h-10zM50 16h10v2h-10zM54 10h1v1h-1zM55 15h5v1h-5zM56 14h4v1h-4zM57 10h3v1h-3zM57 13h3v1h-3zM58 11h2v2h-2zM58 19h2v1h-2zM59 18h1v1h-1z" },
  { fill: "#F2797E", d: "M51 11h7v2h-7zM52 10h2v1h-2zM52 13h5v1h-5zM53 14h3v1h-3zM54 15h1v1h-1zM55 10h2v1h-2z" },
  { fill: "#B33B27", d: "M51 18h8v1h-8z" },
  { fill: "#9C6338", d: "M0 22h63v1h-63z" },
  { fill: "#A8DCCD", d: "M0 23h63v1h-63zM20 39h22v1h-22zM22 37h18v1h-18zM22 40h18v1h-18zM25 36h12v1h-12z" },
  { fill: "#C99634", d: "M20 38h22v1h-22z" },
  { fill: WAINSCOT, d: "M0 24h7v6h-7zM8 24h11v6h-11zM20 24h11v6h-11zM32 24h11v6h-11zM44 29h4v1h-4zM44 24h11v5h-11zM51 29h4v1h-4zM56 24h7v6h-7z" },
  { fill: WAINSCOT_SHADE, d: "M7 24h1v6h-1zM19 24h1v6h-1zM31 24h1v6h-1zM43 24h1v6h-1zM55 24h1v6h-1z" },
  { fill: "#8E5530", d: "M0 30h47v1h-47zM52 30h11v1h-11z" },
  { fill: "#36806F", d: "M48 30h3v1h-3zM51 34h1v2h-1z" },
  { fill: "#6E3F22", d: "M0 31h47v1h-47zM52 31h11v1h-11z" },
  { fill: FLOOR_SHADOW, d: "M0 32h46v1h-46zM53 32h10v1h-10z" },
  { fill: FLOOR_SEAM, d: "M0 39h19v1h-19zM0 33h46v1h-46zM7 35h1v4h-1zM19 41h1v1h-1zM43 41h1v1h-1zM43 39h3v1h-3zM53 33h10v1h-10zM53 39h10v1h-10zM55 35h1v4h-1z" },
  { fill: FLOOR_LIGHT, d: "M0 40h20v1h-20zM0 34h46v1h-46zM42 40h21v1h-21zM53 34h10v1h-10z" },
  { fill: "#5DAE9A", d: "M47 34h4v2h-4z" },
  { fill: FLOOR, d: "M0 35h7v4h-7zM0 41h19v1h-19zM8 38h11v1h-11zM8 37h12v1h-12zM8 36h14v1h-14zM8 35h17v1h-17zM20 41h2v1h-2zM37 35h9v1h-9zM40 41h3v1h-3zM40 36h6v1h-6zM42 37h4v1h-4zM43 38h4v1h-4zM44 41h19v1h-19zM52 38h3v1h-3zM53 35h2v3h-2zM56 35h7v4h-7z" },
  { fill: "rgba(59,42,47,.20)", d: "M46 39h7v1h-7z" },
];

/**
 * A 24 x 42 tile that continues the room past the art's edges on wide screens: wall
 * planks (period 8), wainscot panels (period 12) and the plain trim and floor rows,
 * sampled from the art so it lines up with it at x = 0 and x = 63.
 */
export const SCENE_EDGE_TILE_WIDTH = 24;
export const SCENE_EDGE_TILE: readonly ArtPath[] = [
  { fill: WALL_STRIPE, d: "M0 0h2v1h-2zM8 0h2v1h-2zM16 0h2v1h-2zM0 1h2v1h-2zM8 1h2v1h-2zM16 1h2v1h-2zM0 2h2v1h-2zM8 2h2v1h-2zM16 2h2v1h-2zM0 3h2v1h-2zM8 3h2v1h-2zM16 3h2v1h-2zM0 4h2v1h-2zM8 4h2v1h-2zM16 4h2v1h-2zM0 5h2v1h-2zM8 5h2v1h-2zM16 5h2v1h-2zM0 6h2v1h-2zM8 6h2v1h-2zM16 6h2v1h-2zM0 7h2v1h-2zM8 7h2v1h-2zM16 7h2v1h-2zM0 8h2v1h-2zM8 8h2v1h-2zM16 8h2v1h-2zM0 9h2v1h-2zM8 9h2v1h-2zM16 9h2v1h-2zM0 10h2v1h-2zM8 10h2v1h-2zM16 10h2v1h-2zM0 11h2v1h-2zM8 11h2v1h-2zM16 11h2v1h-2zM0 12h2v1h-2zM8 12h2v1h-2zM16 12h2v1h-2zM0 13h2v1h-2zM8 13h2v1h-2zM16 13h2v1h-2zM0 14h2v1h-2zM8 14h2v1h-2zM16 14h2v1h-2zM0 15h2v1h-2zM8 15h2v1h-2zM16 15h2v1h-2zM0 16h2v1h-2zM8 16h2v1h-2zM16 16h2v1h-2zM0 17h2v1h-2zM8 17h2v1h-2zM16 17h2v1h-2zM0 18h2v1h-2zM8 18h2v1h-2zM16 18h2v1h-2zM0 19h2v1h-2zM8 19h2v1h-2zM16 19h2v1h-2zM0 20h2v1h-2zM8 20h2v1h-2zM16 20h2v1h-2z" },
  { fill: WALL, d: "M2 0h6v1h-6zM10 0h6v1h-6zM18 0h6v1h-6zM2 1h6v1h-6zM10 1h6v1h-6zM18 1h6v1h-6zM2 2h6v1h-6zM10 2h6v1h-6zM18 2h6v1h-6zM2 3h6v1h-6zM10 3h6v1h-6zM18 3h6v1h-6zM2 4h6v1h-6zM10 4h6v1h-6zM18 4h6v1h-6zM2 5h6v1h-6zM10 5h6v1h-6zM18 5h6v1h-6zM2 6h6v1h-6zM10 6h6v1h-6zM18 6h6v1h-6zM2 7h6v1h-6zM10 7h6v1h-6zM18 7h6v1h-6zM2 8h6v1h-6zM10 8h6v1h-6zM18 8h6v1h-6zM2 9h6v1h-6zM10 9h6v1h-6zM18 9h6v1h-6zM2 10h6v1h-6zM10 10h6v1h-6zM18 10h6v1h-6zM2 11h6v1h-6zM10 11h6v1h-6zM18 11h6v1h-6zM2 12h6v1h-6zM10 12h6v1h-6zM18 12h6v1h-6zM2 13h6v1h-6zM10 13h6v1h-6zM18 13h6v1h-6zM2 14h6v1h-6zM10 14h6v1h-6zM18 14h6v1h-6zM2 15h6v1h-6zM10 15h6v1h-6zM18 15h6v1h-6zM2 16h6v1h-6zM10 16h6v1h-6zM18 16h6v1h-6zM2 17h6v1h-6zM10 17h6v1h-6zM18 17h6v1h-6zM2 18h6v1h-6zM10 18h6v1h-6zM18 18h6v1h-6zM2 19h6v1h-6zM10 19h6v1h-6zM18 19h6v1h-6zM2 20h6v1h-6zM10 20h6v1h-6zM18 20h6v1h-6z" },
  { fill: "#FFF4E4", d: "M0 21h24v1h-24z" },
  { fill: "#9C6338", d: "M0 22h24v1h-24z" },
  { fill: "#A8DCCD", d: "M0 23h24v1h-24z" },
  { fill: WAINSCOT, d: "M0 24h7v1h-7zM8 24h11v1h-11zM20 24h4v1h-4zM0 25h7v1h-7zM8 25h11v1h-11zM20 25h4v1h-4zM0 26h7v1h-7zM8 26h11v1h-11zM20 26h4v1h-4zM0 27h7v1h-7zM8 27h11v1h-11zM20 27h4v1h-4zM0 28h7v1h-7zM8 28h11v1h-11zM20 28h4v1h-4zM0 29h7v1h-7zM8 29h11v1h-11zM20 29h4v1h-4z" },
  { fill: WAINSCOT_SHADE, d: "M7 24h1v1h-1zM19 24h1v1h-1zM7 25h1v1h-1zM19 25h1v1h-1zM7 26h1v1h-1zM19 26h1v1h-1zM7 27h1v1h-1zM19 27h1v1h-1zM7 28h1v1h-1zM19 28h1v1h-1zM7 29h1v1h-1zM19 29h1v1h-1z" },
  { fill: "#8E5530", d: "M0 30h24v1h-24z" },
  { fill: "#6E3F22", d: "M0 31h24v1h-24z" },
  { fill: FLOOR_SHADOW, d: "M0 32h24v1h-24z" },
  { fill: FLOOR_SEAM, d: "M0 33h24v1h-24zM0 39h24v1h-24z" },
  { fill: FLOOR_LIGHT, d: "M0 34h24v1h-24zM0 40h24v1h-24z" },
  { fill: FLOOR, d: "M0 35h24v1h-24zM0 36h24v1h-24zM0 37h24v1h-24zM0 38h24v1h-24zM0 41h24v1h-24z" },
];
