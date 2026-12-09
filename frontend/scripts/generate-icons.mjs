// Generates the app icons in public/icons/ from the pixel house of the Tab bar (HomeIcon):
// cream (`on-bar`) on the teal `bar` colour. The "any" icons get the notched 3-step ink
// outline (corners left open); the maskable and Apple icons are full bleed, since the
// platform masks them. No dependencies: a tiny PNG encoder on node:zlib.
//   npm run icons
// The output is committed. src/app/icons.test.ts regenerates it in memory and fails on drift.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const frontendDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ICONS_DIR = path.join(frontendDir, "public/icons");

// Mirrors BRAND_COLORS in src/app/brand.ts (checked by icons.test.ts).
export const COLORS = { bar: "#1D4A4C", onBar: "#FFF4E4", outline: "#2B1C17" };

// HomeIcon (src/features/kit/icons.tsx), 9 × 8 art pixels.
export const HOUSE = [
  "....#....",
  "...#.#...",
  "..#...#..",
  ".#......#",
  "##.....##",
  ".#..##.#.",
  ".#..##.#.",
  ".########",
];

/**
 * Each icon: `size` px square, house art pixel = `scale` px, notched outline `outline` px
 * thick (0 = full bleed).
 */
export const ICONS = [
  { file: "icon-192.png", size: 192, scale: 12, outline: 12 },
  { file: "icon-512.png", size: 512, scale: 32, outline: 32 },
  // Maskable: the house stays inside the 80 % safe circle.
  { file: "icon-maskable-512.png", size: 512, scale: 28, outline: 0 },
  { file: "apple-touch-icon.png", size: 180, scale: 12, outline: 0 },
];

const rgba = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255);

/** RGBA pixels for one icon. */
export function drawIcon({ size, scale, outline }) {
  const px = new Uint8Array(size * size * 4);
  const set = (x, y, color) => px.set(color, (y * size + x) * 4);
  const bar = rgba(COLORS.bar);
  const ink = rgba(COLORS.outline);
  const cream = rgba(COLORS.onBar);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!outline) {
        set(x, y, bar);
        continue;
      }
      const edgeX = x < outline || x >= size - outline;
      const edgeY = y < outline || y >= size - outline;
      if (edgeX && edgeY) continue; // open corner: the notch (transparent)
      set(x, y, edgeX || edgeY ? ink : bar);
    }
  }
  const w = HOUSE[0].length * scale;
  const h = HOUSE.length * scale;
  const left = Math.floor((size - w) / 2);
  const top = Math.floor((size - h) / 2);
  HOUSE.forEach((row, ay) =>
    [...row].forEach((cell, ax) => {
      if (cell !== "#") return;
      for (let y = 0; y < scale; y++)
        for (let x = 0; x < scale; x++) set(left + ax * scale + x, top + ay * scale + y, cream);
    }),
  );
  return px;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** Encodes RGBA pixels as an 8-bit RGBA PNG. */
export function encodePng(size, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // bit depth 8, colour type RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    raw.set(pixels.subarray(y * size * 4, (y + 1) * size * 4), y * (size * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Every icon file name with its PNG bytes. */
export function generateIcons() {
  return ICONS.map((icon) => ({ file: icon.file, png: encodePng(icon.size, drawIcon(icon)) }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(ICONS_DIR, { recursive: true });
  for (const { file, png } of generateIcons()) writeFileSync(path.join(ICONS_DIR, file), png);
  console.log(`Wrote ${ICONS.length} icons to ${path.relative(process.cwd(), ICONS_DIR)}`);
}
