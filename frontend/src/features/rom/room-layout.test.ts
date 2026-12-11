import { describe, expect, it } from "vitest";
import { BUDDY_WIDTH } from "@/features/hjem/art/buddy-idle";
import {
  BUDDY_TOP,
  cameraToShow,
  clampCamera,
  clampToFloor,
  exercisesPastEdges,
  footsteps,
  maxCamera,
  roomWidth,
  slotStandingPoint,
  SLOT_WIDTH,
  snapDirection,
  spotAtX,
  spotSlot,
  spriteLeft,
  stationCenter,
  stationPastEdge,
  tagTop,
  walkDuration,
} from "./room-layout";

// Helkropp A: bench[1], rack[2,3], db[4], lat[5], cable[6].
const SIZES_A = [1, 2, 1, 1, 1];

describe("room geometry", () => {
  it("7 slots (door, 5 stations, Garderobe) fit 1280 px at 3× and need the camera at 375 px", () => {
    expect(roomWidth(5, 3)).toBe(7 * SLOT_WIDTH * 3);
    expect(roomWidth(5, 3)).toBeLessThanOrEqual(1280);
    expect(maxCamera(roomWidth(5, 3), 1280)).toBe(0);
    expect(maxCamera(roomWidth(5, 3), 375)).toBe(roomWidth(5, 3) - 375);
    expect(roomWidth(5, 2)).toBe(7 * SLOT_WIDTH * 2);
  });

  it("stations follow the door slot; sprites sit centred on whole art pixels", () => {
    expect(stationCenter(0, 3)).toBe(SLOT_WIDTH * 3 * 1.5);
    expect(spriteLeft(1, 30, 3)).toBe(SLOT_WIDTH * 3 + 13 * 3);
    expect(spriteLeft(1, 31, 2) % 2).toBe(0);
  });

  it("every second tag drops a row", () => {
    expect(tagTop(1, 3)).toBeGreaterThan(tagTop(0, 3));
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

describe("exercisesPastEdges", () => {
  it("at 375 px from the door: 5 Exercises past the end (rack, db, lat, cable), none before", () => {
    expect(exercisesPastEdges(SIZES_A, 3, 0, 375)).toEqual({ start: 0, end: 5 });
  });

  it("at 1280 px the whole room is in view", () => {
    expect(exercisesPastEdges(SIZES_A, 3, 0, 1280)).toEqual({ start: 0, end: 0 });
  });

  it("panned to the end: the Exercises behind are counted at the start edge", () => {
    const camera = maxCamera(roomWidth(5, 3), 375);
    expect(exercisesPastEdges(SIZES_A, 3, camera, 375)).toEqual({ start: 5, end: 0 });
  });

  it("at 2× on a short landscape screen (812 px wide)", () => {
    expect(exercisesPastEdges(SIZES_A, 2, 0, 812)).toEqual({ start: 0, end: 0 });
    expect(exercisesPastEdges(SIZES_A, 2, 0, 375)).toEqual({ start: 0, end: 3 });
  });

  it("counts only not-done Exercises: done stations past an edge give 0 (no chip)", () => {
    // From the door at 375 px every station but the bench is past the end; all done there.
    expect(exercisesPastEdges([1, 0, 0, 0, 0], 3, 0, 375)).toEqual({ start: 0, end: 0 });
    expect(exercisesPastEdges([1, 0, 1, 0, 0], 3, 0, 375)).toEqual({ start: 0, end: 1 });
  });
});

describe("walking", () => {
  const spotX = (slot: number) => slotStandingPoint(slot, BUDDY_WIDTH).x;

  it("Buddy stands centred in a slot on the standing row, as he does at the door", () => {
    expect(slotStandingPoint(0, BUDDY_WIDTH)).toEqual({ x: 16, y: BUDDY_TOP });
    expect(spotX(0) * 3).toBe(spriteLeft(0, BUDDY_WIDTH, 3));
    expect(spotX(3) * 2).toBe(spriteLeft(3, BUDDY_WIDTH, 2));
    expect(spotSlot({ kind: "station", index: 0 }, 5)).toBe(1);
    expect(spotSlot({ kind: "garderobe" }, 5)).toBe(6);
  });

  it("door → Garderobe at 3× (1008 px) is capped at 1.2 s", () => {
    const distance = (spotX(6) - spotX(0)) * 3;
    expect(distance).toBe(1008);
    expect(walkDuration(distance, 3)).toBeCloseTo(1.2);
    expect(walkDuration(5000, 3)).toBe(1.2);
  });

  it("bench → rack (168 px at 3×) takes 0.2 s, at 2× too", () => {
    const distance = (spotX(2) - spotX(1)) * 3;
    expect(distance).toBe(168);
    expect(walkDuration(distance, 3)).toBeCloseTo(0.2);
    expect(walkDuration((spotX(2) - spotX(1)) * 2, 2)).toBeCloseTo(0.2);
    expect(walkDuration(0, 3)).toBe(0);
  });

  it("the slot of x: the door is no spot; stations; the Garderobe; clamped to the room", () => {
    expect(spotAtX(28, 5)).toBeUndefined();
    expect(spotAtX(-10, 5)).toBeUndefined();
    expect(spotAtX(56, 5)).toEqual({ kind: "station", index: 0 });
    expect(spotAtX(2 * 56 + 28, 5)).toEqual({ kind: "station", index: 1 });
    expect(spotAtX(5 * 56 + 55, 5)).toEqual({ kind: "station", index: 4 });
    expect(spotAtX(6 * 56 + 28, 5)).toEqual({ kind: "garderobe" });
    expect(spotAtX(9999, 5)).toEqual({ kind: "garderobe" });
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

  it("clamps Buddy to the room and to the floor band 8 rows above his standing row", () => {
    expect(clampToFloor({ x: -5, y: BUDDY_TOP - 20 }, 5, BUDDY_WIDTH)).toEqual({ x: 0, y: BUDDY_TOP - 8 });
    expect(clampToFloor({ x: 9999, y: BUDDY_TOP + 4 }, 5, BUDDY_WIDTH)).toEqual({
      x: 7 * SLOT_WIDTH - BUDDY_WIDTH,
      y: BUDDY_TOP,
    });
    expect(clampToFloor({ x: 100, y: BUDDY_TOP - 3 }, 5, BUDDY_WIDTH)).toEqual({ x: 100, y: BUDDY_TOP - 3 });
  });
});

describe("stationPastEdge", () => {
  it("at 375 px from the door: the rack is the first station past the end; none before", () => {
    expect(stationPastEdge("end", 5, 3, 0, 375)).toBe(1);
    expect(stationPastEdge("start", 5, 3, 0, 375)).toBeUndefined();
  });

  it("panned to the end: the cable station is in view, the lat station is the nearest behind", () => {
    const camera = maxCamera(roomWidth(5, 3), 375);
    expect(stationPastEdge("start", 5, 3, camera, 375)).toBe(3);
    expect(stationPastEdge("end", 5, 3, camera, 375)).toBeUndefined();
  });

  it("agrees with the Edge chip count: none when the room fits", () => {
    expect(stationPastEdge("end", 5, 3, 0, 1280)).toBeUndefined();
    expect(stationPastEdge("start", 5, 3, 0, 1280)).toBeUndefined();
  });
  it("skips stations that are not eligible (done)", () => {
    // From the door at 375 px, with the rack done: the dumbbell rack is the nearest.
    expect(stationPastEdge("end", 5, 3, 0, 375, (i) => i !== 1)).toBe(2);
    expect(stationPastEdge("end", 5, 3, 0, 375, () => false)).toBeUndefined();
    const camera = maxCamera(roomWidth(5, 3), 375);
    expect(stationPastEdge("start", 5, 3, camera, 375, (i) => i < 2)).toBe(1);
  });
});
