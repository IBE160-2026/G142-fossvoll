import { describe, expect, it } from "vitest";
import {
  cameraToShow,
  clampCamera,
  exercisesPastEdges,
  maxCamera,
  roomWidth,
  SLOT_WIDTH,
  spriteLeft,
  stationCenter,
  tagTop,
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
});
