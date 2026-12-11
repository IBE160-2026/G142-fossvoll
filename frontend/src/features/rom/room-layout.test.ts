import { describe, expect, it } from "vitest";
import { BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import {
  ARRIVE_RADIUS,
  BUDDY_TOP,
  cameraToShow,
  cameraYFor,
  decorKeepOut,
  clampCamera,
  clampToFloor,
  exercisesPastEdges,
  footsteps,
  JOYSTICK_MIN_STRENGTH,
  JOYSTICK_SPEED,
  joystickStrength,
  maxCamera,
  roomWidth,
  ROW_DROP,
  slotLeft,
  slotStandingPoint,
  SLOT_WIDTH,
  snapDirection,
  spotAtPoint,
  spotSlot,
  spriteLeft,
  stationCenter,
  stationFeetRow,
  stationPastEdge,
  stationsInView,
  stationRow,
  STATION_PITCH,
  tagTop,
  TAG_HEIGHT_PX,
  walkDuration,
  WALK_SPEED,
} from "./room-layout";

// Helkropp A: bench[1], rack[2,3], db[4], lat[5], cable[6].
const FLOOR_Y_FRONT = stationFeetRow(1);
const SIZES_A = [1, 2, 1, 1, 1];

describe("room geometry", () => {
  it("door, 5 zig-zag stations 40 art px apart and the Garderobe: 984 px at 3×, the camera at 375 px", () => {
    expect(roomWidth(5, 3)).toBe((2 * SLOT_WIDTH + SLOT_WIDTH / 2 + 4 * STATION_PITCH + SLOT_WIDTH / 2) * 3);
    expect(roomWidth(5, 3)).toBe(984);
    expect(maxCamera(roomWidth(5, 3), 1280)).toBe(0);
    expect(maxCamera(roomWidth(5, 3), 375)).toBe(984 - 375);
    expect(roomWidth(5, 2)).toBe(656);
  });

  it("stations follow the door slot, a pitch apart; sprites sit centred on whole art pixels", () => {
    expect(stationCenter(0, 3)).toBe(SLOT_WIDTH * 3 * 1.5);
    expect(stationCenter(1, 3) - stationCenter(0, 3)).toBe(STATION_PITCH * 3);
    expect(spriteLeft(1, 5, 30, 3)).toBe(SLOT_WIDTH * 3 + 13 * 3);
    expect(spriteLeft(2, 5, 30, 3)).toBe((SLOT_WIDTH + STATION_PITCH) * 3 + 13 * 3);
    expect(spriteLeft(1, 5, 31, 2) % 2).toBe(0);
    // The Garderobe slot starts half a slot past the last station's centre.
    expect(slotLeft(6, 5, 3)).toBe(stationCenter(4, 3) + (SLOT_WIDTH / 2) * 3);
  });

  it("zig-zag: every second station stands on the front row, its tag under it", () => {
    expect([0, 1, 2, 3, 4].map(stationRow)).toEqual([0, 1, 0, 1, 0]);
    expect(stationFeetRow(1) - stationFeetRow(0)).toBe(ROW_DROP);
    expect(tagTop(1, 3) - tagTop(0, 3)).toBe(ROW_DROP * 3);
    expect(tagTop(2, 3)).toBe(tagTop(0, 3));
  });
});

describe("camera", () => {
  it("clamps to the room", () => {
    expect(clampCamera(-40, 1176, 375)).toBe(0);
    expect(clampCamera(5000, 1176, 375)).toBe(801);
    expect(clampCamera(100, 1176, 1280)).toBe(0);
  });

  it("leaves a target in view alone, else centres it", () => {
    expect(cameraToShow(0, 200, 300, 1176, 375)).toBe(0);
    expect(cameraToShow(0, 500, 600, 1176, 375)).toBe(Math.round(550 - 187.5));
    // The Garderobe at the far end: clamped to the room's end.
    expect(cameraToShow(0, 1100, 1170, 1176, 375)).toBe(801);
    // Back to the start.
    expect(cameraToShow(801, 0, 100, 1176, 375)).toBe(0);
  });
});

describe("stationsInView", () => {
  it("at 375 px from the door: the bench and the rack (centres 252 and 372 px)", () => {
    expect(stationsInView(5, 3, 0, 375)).toEqual([true, true, false, false, false]);
  });

  it("at 1280 px every station is in view", () => {
    expect(stationsInView(5, 3, 0, 1280)).toEqual([true, true, true, true, true]);
  });

  it("panned to the end: the lat and cable stations", () => {
    const camera = maxCamera(roomWidth(5, 3), 375);
    expect(stationsInView(5, 3, camera, 375)).toEqual([false, false, false, true, true]);
  });

  it("agrees with the Edge chips: a station is in view exactly when it is past neither edge", () => {
    for (const camera of [0, 100, 250, 400, 609]) {
      const inView = stationsInView(5, 3, camera, 375);
      inView.forEach((shown, i) => {
        const one = [0, 0, 0, 0, 0];
        one[i] = 1;
        const past = exercisesPastEdges(one, 3, camera, 375);
        expect(shown).toBe(past.start + past.end === 0);
      });
    }
  });
});

describe("exercisesPastEdges", () => {
  it("at 375 px from the door: 3 Exercises past the end (db, lat, cable), none before", () => {
    expect(exercisesPastEdges(SIZES_A, 3, 0, 375)).toEqual({ start: 0, end: 3 });
  });

  it("at 1280 px the whole room is in view", () => {
    expect(exercisesPastEdges(SIZES_A, 3, 0, 1280)).toEqual({ start: 0, end: 0 });
  });

  it("panned to the end: the Exercises behind are counted at the start edge", () => {
    const camera = maxCamera(roomWidth(5, 3), 375);
    expect(exercisesPastEdges(SIZES_A, 3, camera, 375)).toEqual({ start: 4, end: 0 });
  });

  it("at 2× on a short landscape screen (812 px wide)", () => {
    expect(exercisesPastEdges(SIZES_A, 2, 0, 812)).toEqual({ start: 0, end: 0 });
    expect(exercisesPastEdges(SIZES_A, 2, 0, 375)).toEqual({ start: 0, end: 2 });
  });

  it("counts only not-done Exercises: done stations past an edge give 0 (no chip)", () => {
    // From the door at 375 px the db, lat and cable stations are past the end; all done there.
    expect(exercisesPastEdges([1, 0, 0, 0, 0], 3, 0, 375)).toEqual({ start: 0, end: 0 });
    expect(exercisesPastEdges([1, 0, 1, 0, 0], 3, 0, 375)).toEqual({ start: 0, end: 1 });
  });
});

describe("walking", () => {
  const stand = (slot: number) => slotStandingPoint(slot, 5, BUDDY_WIDTH);
  const walk = (a: number, b: number, scale: number) =>
    Math.hypot(stand(b).x - stand(a).x, stand(b).y - stand(a).y) * scale;

  it("Buddy stands centred on a spot, on its row's standing row, as he does at the door", () => {
    expect(stand(0)).toEqual({ x: 16, y: BUDDY_TOP });
    expect(stand(1)).toEqual({ x: 72, y: BUDDY_TOP });
    expect(stand(2)).toEqual({ x: 72 + STATION_PITCH, y: BUDDY_TOP + ROW_DROP });
    expect(stand(6)).toEqual({ x: 288, y: BUDDY_TOP });
    expect(stand(0).x * 3).toBe(spriteLeft(0, 5, BUDDY_WIDTH, 3));
    expect(stand(3).x * 2).toBe(spriteLeft(3, 5, BUDDY_WIDTH, 2));
    expect(spotSlot({ kind: "station", index: 0 }, 5)).toBe(1);
    expect(spotSlot({ kind: "garderobe" }, 5)).toBe(6);
  });

  it("door → Garderobe at 3× (816 px) takes under 1.2 s; longer walks are capped", () => {
    expect(walk(0, 6, 3)).toBe(816);
    expect(walkDuration(walk(0, 6, 3), 3)).toBeCloseTo(816 / 840);
    expect(walkDuration(5000, 3)).toBe(1.2);
  });

  it("bench → rack is a diagonal step down to the front row, as quick at 2×", () => {
    expect(walk(1, 2, 3)).toBeCloseTo(Math.hypot(STATION_PITCH, ROW_DROP) * 3);
    expect(walkDuration(walk(1, 2, 3), 3)).toBeCloseTo(walkDuration(walk(1, 2, 2), 2));
    expect(walkDuration(0, 3)).toBe(0);
  });

  it("the spot nearest to a point: the door is no spot; stations on both rows; the Garderobe", () => {
    expect(spotAtPoint(stand(0), 5, BUDDY_WIDTH)).toBeUndefined();
    expect(spotAtPoint({ x: -10, y: BUDDY_TOP }, 5, BUDDY_WIDTH)).toBeUndefined();
    expect(spotAtPoint(stand(1), 5, BUDDY_WIDTH)).toEqual({ kind: "station", index: 0 });
    expect(spotAtPoint({ x: stand(1).x, y: BUDDY_TOP - 8 }, 5, BUDDY_WIDTH)).toEqual({ kind: "station", index: 0 });
    expect(spotAtPoint(stand(2), 5, BUDDY_WIDTH)).toEqual({ kind: "station", index: 1 });
    expect(spotAtPoint(stand(5), 5, BUDDY_WIDTH)).toEqual({ kind: "station", index: 4 });
    expect(spotAtPoint(stand(6), 5, BUDDY_WIDTH)).toEqual({ kind: "garderobe" });
    expect(spotAtPoint({ x: 9999, y: BUDDY_TOP }, 5, BUDDY_WIDTH)).toEqual({ kind: "garderobe" });
  });

  it("footsteps every 8 art px, neither on the start nor the target, alternating ±1 row", () => {
    const steps = footsteps({ x: 0, y: 50 }, { x: 56, y: 50 });
    expect(steps).toHaveLength(6);
    expect(steps.map((s) => s.x)).toEqual([8, 16, 24, 32, 40, 48]);
    expect(steps.map((s) => s.y)).toEqual([49, 51, 49, 51, 49, 51]);
    expect(footsteps({ x: 0, y: 50 }, { x: 57, y: 50 })).toHaveLength(7);
    expect(footsteps({ x: 336, y: 50 }, { x: 0, y: 50 })).toHaveLength(41);
    expect(footsteps({ x: 10, y: 10 }, { x: 10, y: 10 })).toEqual([]);
    expect(footsteps({ x: 10, y: 10 }, { x: 15, y: 10 })).toEqual([]);
  });
});

describe("Joystick", () => {
  it("snaps a drag to 8 directions of 45°", () => {
    expect(snapDirection(40, 0)).toEqual({ x: 1, y: 0 });
    expect(snapDirection(-40, 3)).toEqual({ x: -1, y: 0 });
    expect(snapDirection(0, -40)).toEqual({ x: 0, y: -1 });
    expect(snapDirection(2, 40)).toEqual({ x: 0, y: 1 });
    const upRight = snapDirection(30, -26)!;
    expect(upRight.x).toBeCloseTo(Math.SQRT1_2);
    expect(upRight.y).toBeCloseTo(-Math.SQRT1_2);
    // 22.4° still snaps to the axis; 22.6° to the diagonal.
    const deg = (d: number) => [20 * Math.cos((d * Math.PI) / 180), 20 * Math.sin((d * Math.PI) / 180)] as const;
    expect(snapDirection(...deg(22.4))).toEqual({ x: 1, y: 0 });
    expect(snapDirection(...deg(22.6))!.y).toBeCloseTo(Math.SQRT1_2);
    expect(snapDirection(...deg(-170))).toEqual({ x: -1, y: 0 });
  });

  it("ignores a drag inside the 12 px deadzone", () => {
    expect(snapDirection(0, 0)).toBeUndefined();
    expect(snapDirection(8, -8)).toBeUndefined();
    expect(snapDirection(11.9, 0)).toBeUndefined();
    expect(snapDirection(12, 0)).toEqual({ x: 1, y: 0 });
  });

  it("pushes harder the further the drag: 0 in the deadzone, 0.3 just past it, 1 at the rim, in 0.1 steps", () => {
    expect(joystickStrength(0, 0, 64)).toBe(0);
    expect(joystickStrength(11, 0, 64)).toBe(0);
    expect(joystickStrength(12, 0, 64)).toBe(JOYSTICK_MIN_STRENGTH);
    expect(joystickStrength(43, 0, 64)).toBe(0.7);
    expect(joystickStrength(0, -64, 64)).toBe(1);
    expect(joystickStrength(300, 300, 64)).toBe(1);
    expect(joystickStrength(30, 0, 64) * 10 % 1).toBeCloseTo(0);
  });

  it("is slower than a tap-to-walk: 400 CSS px/s at 3×", () => {
    expect(JOYSTICK_SPEED * 3).toBe(400);
    expect(JOYSTICK_SPEED).toBeLessThan(WALK_SPEED);
  });

  it("lets Buddy roam down to the bottom of the view, never less than the front row", () => {
    expect(clampToFloor({ x: 100, y: 500 }, 5, BUDDY_WIDTH, 220)).toEqual({ x: 100, y: 220 });
    expect(clampToFloor({ x: 100, y: 500 }, 5, BUDDY_WIDTH, 10)).toEqual({ x: 100, y: BUDDY_TOP + ROW_DROP });
    expect(clampToFloor({ x: 100, y: 150 }, 5, BUDDY_WIDTH, 220)).toEqual({ x: 100, y: 150 });
  });

  it("a release arrives only near a spot: out on the floor it is no spot", () => {
    const bench = slotStandingPoint(1, 5, BUDDY_WIDTH);
    expect(spotAtPoint({ x: bench.x + 10, y: bench.y + 10 }, 5, BUDDY_WIDTH, ARRIVE_RADIUS)).toEqual({
      kind: "station",
      index: 0,
    });
    expect(spotAtPoint({ x: bench.x, y: bench.y + 120 }, 5, BUDDY_WIDTH, ARRIVE_RADIUS)).toBeUndefined();
  });

  it("clamps Buddy to the room and to the floor: 8 rows above the back row down to the front row", () => {
    expect(clampToFloor({ x: -5, y: BUDDY_TOP - 20 }, 5, BUDDY_WIDTH)).toEqual({ x: 0, y: BUDDY_TOP - 8 });
    expect(clampToFloor({ x: 9999, y: BUDDY_TOP + 999 }, 5, BUDDY_WIDTH)).toEqual({
      x: 328 - BUDDY_WIDTH,
      y: BUDDY_TOP + ROW_DROP,
    });
    expect(clampToFloor({ x: 100, y: BUDDY_TOP - 3 }, 5, BUDDY_WIDTH)).toEqual({ x: 100, y: BUDDY_TOP - 3 });
  });
});

describe("stationPastEdge", () => {
  it("at 375 px from the door: the dumbbell rack is the first station past the end; none before", () => {
    expect(stationPastEdge("end", 5, 3, 0, 375)).toBe(2);
    expect(stationPastEdge("start", 5, 3, 0, 375)).toBeUndefined();
  });

  it("panned to the end: the lat and cable stations are in view, the dumbbell rack is the nearest behind", () => {
    const camera = maxCamera(roomWidth(5, 3), 375);
    expect(stationPastEdge("start", 5, 3, camera, 375)).toBe(2);
    expect(stationPastEdge("end", 5, 3, camera, 375)).toBeUndefined();
  });

  it("agrees with the Edge chip count: none when the room fits", () => {
    expect(stationPastEdge("end", 5, 3, 0, 1280)).toBeUndefined();
    expect(stationPastEdge("start", 5, 3, 0, 1280)).toBeUndefined();
  });
  it("skips stations that are not eligible (done)", () => {
    // From the door at 375 px, with the dumbbell rack done: the lat station is the nearest.
    expect(stationPastEdge("end", 5, 3, 0, 375, (i) => i !== 2)).toBe(3);
    expect(stationPastEdge("end", 5, 3, 0, 375, () => false)).toBeUndefined();
    const camera = maxCamera(roomWidth(5, 3), 375);
    expect(stationPastEdge("start", 5, 3, camera, 375, (i) => i < 2)).toBe(1);
  });
});

describe("cameraYFor", () => {
  it("is 0 when the station and its tag fit the view from the top", () => {
    expect(cameraYFor(1, 34, 3, 800)).toBe(0);
    expect(cameraYFor(0, 28, 3, 300)).toBe(0);
  });

  it("moves down just enough to show a front-row tag over a phone's sheet, never past the sprite's top", () => {
    const view = 420;
    const y = cameraYFor(1, 34, 3, view);
    expect(y).toBe(Math.ceil(tagTop(1, 3) + TAG_HEIGHT_PX - view));
    expect(y).toBeGreaterThan(0);
    // A tiny view: stop at the sprite's top (4 art px above it).
    expect(cameraYFor(1, 34, 3, 60)).toBe((FLOOR_Y_FRONT - 34 - 4) * 3);
  });
});

describe("decorKeepOut", () => {
  it("covers each machine and its tag, the door and the Garderobe", () => {
    const boxes = decorKeepOut(5, [28, 34, 20, 36, 36]);
    expect(boxes).toHaveLength(7);
    const bench = boxes[0];
    expect(bench.left).toBeLessThan(stationCenter(0, 1));
    expect(bench.right).toBeGreaterThan(stationCenter(0, 1));
    expect(bench.bottom).toBeGreaterThan(stationFeetRow(0));
  });
});
