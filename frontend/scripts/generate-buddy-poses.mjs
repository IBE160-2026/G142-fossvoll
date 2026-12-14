// Generates the art of Buddy's reaction to a logged Set (Story 7.6) in src/features/hjem/art/:
//   buddy-lift.tsx   the 2-frame lift, taken from the UX mockup buddy-1.html (`a-lift0`, `a-lift1`)
//   buddy-heart.tsx  the heart that rises over the cheer (`i-heart16` of the same mockup)
//   buddy-sip.tsx    the NEW 2-frame sip: the idle frame (and the blink frame for the drinking
//                    frame, so his eyes are closed) with a drawn arm, plus the mint bottle
//   npm run poses
// Never hand-edit the output; change the pixel maps below and run it again. The output is
// committed; buddy-art.test.ts checks every frame stays inside 24 x 32 and keeps the idle
// palette. The bottle is a separate "prop" list per frame: its cap and label share hexes with
// the headband, which a look recolors, so the props are drawn after the recolor and never
// recolored themselves.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const artDir = path.join(frontendDir, "src/features/hjem/art");
const MOCKUP = path.join(
  frontendDir,
  "../.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/mockups/buddy-1.html",
);

// ---------- Reading ----------

/** The ArtPath list of an exported const in one of the generated art files. */
function readFrame(file, name) {
  const source = readFileSync(path.join(artDir, file), "utf8");
  const body = source.match(new RegExp(`export const ${name}[^=]*=\\s*\\[(.*?)\\n\\];`, "s"))[1];
  return [...body.matchAll(/fill: "([^"]+)", d: "([^"]+)"/g)].map((m) => ({ fill: m[1], d: m[2] }));
}

/** The ArtPath list of a `<symbol>` in the mockup. */
function readSymbol(html, id) {
  const symbol = html.match(new RegExp(`<symbol id="${id}".*?</symbol>`, "s"))[0];
  return [...symbol.matchAll(/fill="([^"]+)" d="([^"]+)"/g)].map((m) => ({ fill: m[1], d: m[2] }));
}

// ---------- Pixels ----------

const rectsOf = (d) => [...d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)].map((m) => m.slice(1).map(Number));

/** fill grid: grid[y][x] = fill or null */
function toGrid(paths, width = 24, height = 32) {
  const grid = Array.from({ length: height }, () => Array(width).fill(null));
  for (const { fill, d } of paths) {
    for (const [x, y, w, h] of rectsOf(d)) {
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) grid[yy][xx] = fill;
    }
  }
  return grid;
}

/** One path per fill (in `order`), each a set of 1-row runs, in the generated frames' format. */
function toPaths(grid, order) {
  const byFill = new Map();
  grid.forEach((row, y) =>
    row.forEach((fill, x) => {
      if (fill) byFill.set(fill, [...(byFill.get(fill) ?? []), [x, y]]);
    }),
  );
  const fills = [...byFill.keys()];
  const unknown = fills.filter((fill) => !order.includes(fill));
  if (unknown.length) throw new Error(`fills outside the palette: ${unknown}`);
  return order
    .filter((fill) => byFill.has(fill))
    .map((fill) => {
      const pixels = byFill.get(fill);
      let d = "";
      for (let i = 0; i < pixels.length; ) {
        let j = i + 1;
        while (j < pixels.length && pixels[j][1] === pixels[i][1] && pixels[j][0] === pixels[j - 1][0] + 1) j++;
        d += `M${pixels[i][0]} ${pixels[i][1]}h${j - i}v1h-${j - i}z`;
        i = j;
      }
      return { fill, d };
    });
}

/** Paints rows of characters: [y, x, chars]; a space leaves the pixel, "." clears it. */
function paint(grid, colors, rows) {
  for (const [y, x0, chars] of rows) {
    [...chars].forEach((ch, i) => {
      if (ch === " ") return;
      grid[y][x0 + i] = ch === "." ? null : colors[ch];
    });
  }
}

// ---------- Palette (the idle frames' fills, in their order) ----------

const IDLE_0 = readFrame("buddy-idle.tsx", "BUDDY_IDLE_0");
const BLINK = readFrame("buddy-idle.tsx", "BUDDY_BLINK");
const PALETTE = IDLE_0.map((p) => p.fill);
const COLORS = {
  "#": "#3B2A2F",
  s: "#F6B48C",
  d: "#DE8F6E",
  m: "#EE9C78",
};
const DUMBBELL = ["#D3CEE3", "#9A85DB"];
// Bottle (mockup: bottle #BFE3F0 / #E8F6FB, cap #3F9A80, label #5FBF9F).
const BOTTLE = { "#": "#3B2A2F", c: "#3F9A80", l: "#5FBF9F", w: "#BFE3F0", h: "#E8F6FB" };
const BOTTLE_ORDER = ["#3B2A2F", "#BFE3F0", "#E8F6FB", "#3F9A80", "#5FBF9F"];

// ---------- The sip frames ----------

/** The left arm hangs at x2..5, y15..19 on the idle frame. Clear it and close the body's edge. */
function withoutLeftArm(grid) {
  for (let y = 15; y <= 19; y++) for (let x = 2; x <= 3; x++) grid[y][x] = null;
  for (let y = 16; y <= 18; y++) {
    grid[y][4] = COLORS["#"];
    grid[y][5] = COLORS.s;
  }
}

// Sip 1, "hold": the bottle stands in his left fist, against his cheek. Eyes open.
const SIP_0_BOTTLE = [
  [8, 2, "##"],
  [9, 1, "#cc#"],
  [10, 1, "#hw#"],
  [11, 1, "#hw#"],
  [12, 1, "#ll#"],
  [13, 1, "#ww#"],
  [14, 1, "#ww#"],
  [15, 1, "####"],
];

// Sip 2, "drink": the arm brings the bottle to his mouth, eyes closed.
// The raised arm (a limb row from the shoulder, a fist round the bottle's foot) and the bottle.
const SIP_1_ARM = [
  [17, 5, "####"],
  [18, 5, "mmmm"],
  [19, 5, "mmmm"],
  [20, 5, "####"],
];
const SIP_1_BOTTLE = [
  [14, 10, "##"],
  [15, 9, "#cc#"],
  [16, 9, "#hw#"],
  [17, 9, "#hw#"],
  [18, 9, "#ll#"],
  [19, 9, "#ww#"],
  [20, 9, "####"],
];

function sipFrame(base, arm, armRows) {
  const grid = toGrid(base);
  if (arm) {
    withoutLeftArm(grid);
    paint(grid, COLORS, armRows);
  }
  return toPaths(grid, [...PALETTE]);
}

function propGrid(rows) {
  const grid = Array.from({ length: 32 }, () => Array(24).fill(null));
  paint(grid, BOTTLE, rows);
  return toPaths(grid, BOTTLE_ORDER);
}

// ---------- Writing ----------

const q = (text) => JSON.stringify(text);
const list = (name, doc, paths) =>
  `${doc}\nexport const ${name}: readonly ArtPath[] = [\n${paths.map((p) => `  { fill: ${q(p.fill)}, d: ${q(p.d)} },`).join("\n")}\n];\n`;

const html = readFileSync(MOCKUP, "utf8");

// Lift: the mockup frames, regrouped to the idle palette's order, the dumbbell last.
function liftFrame(id) {
  const grid = toGrid(readSymbol(html, id));
  return toPaths(grid, [...PALETTE, ...DUMBBELL]);
}
writeFileSync(
  path.join(artDir, "buddy-lift.tsx"),
  `// GENERATED by scripts/generate-buddy-poses.mjs from the UX mockup buddy-1.html (Buddy A "Kapsel"):
// \`a-lift0\` and \`a-lift1\`, the 2-frame lift (the right arm curls a dumbbell), in the idle
// palette's order with the dumbbell's two fills (\`#D3CEE3\` bar, \`#9A85DB\` plates) last: a look
// never recolors them. 24 x 32 art px each.
import type { ArtPath } from "./ArtPaths";

${list("BUDDY_LIFT_0", "/** Lift frame 1: the dumbbell low. The resting frame under reduced motion. */", liftFrame("a-lift0"))}
${list("BUDDY_LIFT_1", "/** Lift frame 2: the dumbbell raised. */", liftFrame("a-lift1"))}`,
);

// Heart: two fills, 7 x 6 art px.
const heart = toPaths(toGrid(readSymbol(html, "i-heart16"), 7, 6), ["#3B2A2F", "#FF8FA0"]);
writeFileSync(
  path.join(artDir, "buddy-heart.tsx"),
  `// GENERATED by scripts/generate-buddy-poses.mjs from the UX mockup buddy-1.html: \`i-heart16\`,
// the heart that rises over Buddy's cheer. 7 x 6 art px, outline \`#3B2A2F\` and fill \`#FF8FA0\`.
import type { ArtPath } from "./ArtPaths";

export const HEART_WIDTH = 7;
export const HEART_HEIGHT = 6;

${list("BUDDY_HEART", "/** The heart. */", heart)}`,
);

// Sip.
writeFileSync(
  path.join(artDir, "buddy-sip.tsx"),
  `// GENERATED by scripts/generate-buddy-poses.mjs (Story 7.6): the new "sip" pose, which the UX
// mockup only sketches (\`s-bottle\`). Drawn from the idle frame \`BUDDY_IDLE_0\` (sip 1, he holds
// the mint bottle against his cheek) and the blink frame (sip 2, eyes closed, the bottle at his
// mouth), in the idle palette. The bottle is a separate prop list per frame: its cap and label
// hexes equal the headband's, which a look recolors, so a look draws the props after the recolor.
// 24 x 32 art px each.
import type { ArtPath } from "./ArtPaths";

${list("BUDDY_SIP_0", "/** Sip frame 1: the bottle held at his cheek. The resting frame under reduced motion. */", sipFrame(IDLE_0, false))}
${list("BUDDY_SIP_1", "/** Sip frame 2: the bottle at his mouth, eyes closed. */", sipFrame(BLINK, true, SIP_1_ARM))}
${list("BUDDY_SIP_0_PROPS", "/** The bottle of sip frame 1, never recolored. */", propGrid(SIP_0_BOTTLE))}
${list("BUDDY_SIP_1_PROPS", "/** The bottle of sip frame 2, never recolored. */", propGrid(SIP_1_BOTTLE))}`,
);
console.log("wrote buddy-lift.tsx, buddy-heart.tsx, buddy-sip.tsx");
