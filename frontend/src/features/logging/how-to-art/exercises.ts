// The six launch Exercises' How-To loops: two key positions each, from the NHI page recorded
// in `content/how-to.nb.json`. Side view, Buddy facing right, floor on row 30.
import { Canvas } from "./canvas";
import { DUMBBELL, HEAD, PLATE, TORSO, headAndTorso, leg, rotateLeft, shadow } from "./parts";

export type HowToFrames = readonly [Canvas, Canvas];

/** Standing legs under a torso at (tx, ty = 14): feet flat, shoulder-width (side view). */
function standingLegs(c: Canvas, tx: number): void {
  leg(c, [tx + 2, 22], [tx + 2, 25], [tx + 2, 27]);
  leg(c, [tx + 5, 22], [tx + 5, 25], [tx + 5, 27]);
}

// ---------- Benkpress (NHI: lie on the back, feet flat, lower the bar calmly to the chest, press up) ----------

function bench(c: Canvas): void {
  // Pad and legs of a flat bench.
  c.rect(4, 19, 24, 3, "o").rect(5, 20, 22, 1, "y").rect(5, 19, 22, 1, "Y");
  c.rect(7, 22, 2, 8, "G").rect(23, 22, 2, 8, "G");
  shadow(c, 4, 30);
}

function benchPress(up: boolean): Canvas {
  const c = new Canvas();
  bench(c);
  // Lying on the back: torso and head turned face-up, head at the left end of the bench.
  const torso = rotateLeft(TORSO);
  const head = rotateLeft(HEAD);
  c.stamp(torso, 17, 11);
  // Thigh along the bench, knee bent, foot flat on the floor.
  leg(c, [24, 15], [30, 15], [31, 27]);
  c.stamp(head, 6, 8);
  // Arm: shoulder over the chest; straight up, or elbow bent below the chest and the bar low.
  if (up) {
    c.limb([[20, 12], [20, 6], [20, 3]]);
    c.stamp(PLATE, 17, 0);
  } else {
    c.limb([[20, 13], [19, 17], [20, 10]]);
    c.stamp(PLATE, 17, 5);
  }
  return c;
}

// ---------- Knebøy (NHI: bar on the shoulders, feet shoulder-width, back straight, heels down, hips to knee level) ----------

function squat(down: boolean): Canvas {
  const c = new Canvas();
  shadow(c, 9, 18);
  // The bar rests on the upper back: the near plate is seen end-on at the shoulders, in
  // front of the back of the head, with the hands on the bar.
  if (!down) {
    headAndTorso(c, 14, 14);
    standingLegs(c, 14);
    c.limb([[17, 16], [14, 19], [12, 15]]);
    c.stamp(PLATE, 9, 10);
  } else {
    // Hips back to knee level, knees over the feet, heels down, back straight and leaning forward a little.
    leg(c, [13, 24], [21, 23], [20, 27]);
    headAndTorso(c, 11, 17, 2);
    leg(c, [16, 24], [23, 23], [22, 27]);
    c.limb([[14, 19], [11, 22], [10, 18]]);
    c.stamp(PLATE, 7, 13);
  }
  return c;
}

// ---------- Skulderpress (NHI militærpress: seated, upright back rest, bar from the front of the shoulders overhead) ----------

function seat(c: Canvas): void {
  // Upright back rest behind Buddy and a seat under him.
  c.rect(8, 6, 3, 24, "o").rect(9, 7, 1, 22, "y");
  c.rect(8, 21, 16, 3, "o").rect(9, 22, 14, 1, "y");
  c.rect(14, 24, 2, 6, "G");
  shadow(c, 7, 22);
}

function shoulderPress(up: boolean): Canvas {
  const c = new Canvas();
  seat(c);
  headAndTorso(c, 11, 14);
  // Seated: thigh along the seat, shin down to the floor.
  leg(c, [14, 20], [22, 20], [23, 27]);
  if (up) {
    c.limb([[16, 15], [17, 9], [17, 2]]);
    c.stamp(PLATE, 14, 0);
  } else {
    // The bar on the front of the shoulders, below the chin.
    c.limb([[16, 15], [20, 19], [22, 15]]);
    c.stamp(PLATE, 20, 11);
  }
  return c;
}

// ---------- Bicepscurl (NHI curl med manual: dumbbell from the side up to the front of the shoulder, elbow still) ----------

function curl(up: boolean): Canvas {
  const c = new Canvas();
  shadow(c, 12, 14);
  headAndTorso(c, 15, 14);
  standingLegs(c, 15);
  // The elbow stays at the side; only the forearm moves.
  if (up) {
    c.limb([[20, 16], [21, 21], [25, 17]]);
    c.stamp(DUMBBELL, 24, 14);
  } else {
    c.limb([[20, 16], [21, 21], [23, 24]]);
    c.stamp(DUMBBELL, 22, 23);
  }
  return c;
}

// ---------- Nedtrekk (NHI: seated, thighs under the pad, lean back slightly, bar down to the upper chest) ----------

function pulldownMachine(c: Canvas): void {
  // Column with the pulley at the top, seat and thigh pad.
  c.rect(30, 0, 3, 30, "o").rect(31, 0, 1, 30, "G");
  c.rect(20, 0, 13, 2, "o").rect(21, 0, 11, 1, "G");
  c.rect(8, 22, 16, 3, "o").rect(9, 23, 14, 1, "y");
  c.rect(14, 25, 2, 5, "G");
  c.rect(17, 16, 6, 3, "o").rect(18, 17, 4, 1, "y");
  shadow(c, 7, 27);
}

function pulldown(down: boolean): Canvas {
  const c = new Canvas();
  pulldownMachine(c);
  if (!down) {
    c.line([21, 2], [21, 3], "k");
    headAndTorso(c, 11, 15);
    leg(c, [14, 21], [21, 20], [22, 27]);
    c.limb([[16, 16], [18, 9], [20, 4]]);
    c.rect(19, 3, 4, 2, "g");
  } else {
    // Leaning back a little; the bar comes to the upper chest.
    c.line([21, 2], [20, 14], "k");
    headAndTorso(c, 10, 15, -1);
    leg(c, [13, 21], [21, 20], [22, 27]);
    c.limb([[15, 16], [13, 21], [18, 16]]);
    c.rect(18, 14, 4, 2, "g");
  }
  return c;
}

// ---------- Triceps pushdown (NHI: elbows at the sides, only the forearms move, press the bar down) ----------

function cableColumn(c: Canvas): void {
  c.rect(30, 0, 3, 30, "o").rect(31, 0, 1, 30, "G");
  c.rect(24, 0, 9, 2, "o").rect(25, 0, 7, 1, "G");
  shadow(c, 10, 22);
}

function pushdown(down: boolean): Canvas {
  const c = new Canvas();
  cableColumn(c);
  headAndTorso(c, 14, 14);
  standingLegs(c, 14);
  if (!down) {
    c.line([25, 2], [23, 15], "k");
    c.limb([[18, 16], [18, 21], [22, 16]]);
    c.rect(22, 15, 3, 2, "g");
  } else {
    c.line([25, 2], [22, 22], "k");
    c.limb([[18, 16], [18, 21], [21, 24]]);
    c.rect(21, 23, 3, 2, "g");
  }
  return c;
}

/** Two frames per Exercise: the start position first (shown still under reduced motion). */
export const HOW_TO_ART: Record<string, HowToFrames> = {
  "how-to.bench-press-barbell": [benchPress(true), benchPress(false)],
  "how-to.squat-barbell": [squat(false), squat(true)],
  "how-to.shoulder-press-barbell": [shoulderPress(false), shoulderPress(true)],
  "how-to.biceps-curl-dumbbell": [curl(false), curl(true)],
  "how-to.lat-pulldown-machine": [pulldown(false), pulldown(true)],
  "how-to.triceps-pushdown-cable": [pushdown(false), pushdown(true)],
};
