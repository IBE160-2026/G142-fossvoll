import { describe, expect, it } from "vitest";
import { dateLabel, historyRows } from "./history";
import type { SessionEvent } from "./session";

const names = { splits: [{ workouts: [{ id: "workout.full-body-a", name: "Hele kroppen A" }] }] } as never;
const start = (id: string, at: string, date: string, exercises = 6): SessionEvent => ({
  id,
  type: "SessionStarted",
  occurredAt: at,
  data: {
    workoutId: "w",
    templateId: "workout.full-body-a",
    source: "rotation",
    localStartDate: date,
    timeZone: "Europe/Oslo",
    exercises: Array.from({ length: exercises }, (_, i) => ({ exerciseId: `e${i}`, plannedSets: 3, equipmentId: "q" })),
  },
});
const finish = (id: string, at: string, sets: number): SessionEvent => ({
  id,
  type: "SessionFinished",
  occurredAt: at,
  data: { loggedSetCount: sets, finishedAt: at },
});

describe("historyRows", () => {
  const events = [
    start("a", "2026-11-23T10:00:00.000Z", "2026-11-23"),
    finish("a", "2026-11-23T10:52:00.000Z", 18),
    start("b", "2026-11-25T10:00:00.000Z", "2026-11-25", 1),
    finish("b", "2026-11-25T10:20:00.000Z", 0),
    start("c", "2026-11-27T10:00:00.000Z", "2026-11-27"),
  ];
  it("lists finished Sessions newest first and skips open ones", () => {
    expect(historyRows(events, new Map([["a", 18]]), names).map((r) => r.id)).toEqual(["b", "a"]);
  });
  it("derives name, minutes, exercises and XP from earned Sets (deleted ones included)", () => {
    const [, a] = historyRows(events, new Map([["a", 19]]), names);
    expect(a).toMatchObject({ name: "Hele kroppen A", minutes: 52, exerciseCount: 6, loggedSetCount: 18, xp: 19 * 15 + 50 });
  });
  it("gives a zero-Set finish no XP and a 1-exercise count", () => {
    const [b] = historyRows(events, new Map(), names);
    expect(b).toMatchObject({ loggedSetCount: 0, xp: 0, exerciseCount: 1 });
  });
  it("is empty without finishes", () => {
    expect(historyRows([events[4]!], new Map(), names)).toEqual([]);
  });
});

describe("dateLabel", () => {
  it("formats weekday, day and month in bokmål", () => {
    expect(dateLabel("2026-11-25")).toBe("Ons 25. nov");
    expect(dateLabel("2026-12-13")).toBe("Søn 13. des");
  });
});
