import { describe, expect, it } from "vitest";
import { finishesOf, level } from "./level";
import type { SessionEvent } from "./session";

describe("level", () => {
  it("starts at 1", () => {
    expect(level([])).toBe(1);
  });

  it("is 1 + the finishes with ≥ 1 Set", () => {
    expect(level([{ loggedSetCount: 18 }])).toBe(2);
    expect(level([{ loggedSetCount: 1 }, { loggedSetCount: 0 }, { loggedSetCount: 5 }])).toBe(3);
  });

  it("zero-Set finishes give no Level", () => {
    expect(level([{ loggedSetCount: 0 }, { loggedSetCount: 0 }])).toBe(1);
  });
});

describe("finishesOf", () => {
  const snapshot = {
    workoutId: "w",
    templateId: "workout.full-body-a",
    source: "rotation" as const,
    localStartDate: "2026-12-11",
    timeZone: "Europe/Oslo",
    exercises: [],
  };
  const started = (id: string): SessionEvent => ({ id, type: "SessionStarted", occurredAt: "2026-12-11T10:00:00Z", data: snapshot });
  const finished = (id: string, loggedSetCount: number): SessionEvent => ({
    id,
    type: "SessionFinished",
    occurredAt: "2026-12-11T11:00:00Z",
    data: { loggedSetCount, finishedAt: "2026-12-11T11:00:00Z" },
  });

  it("takes only the finishes, so an open Session gives no Level", () => {
    expect(finishesOf([started("a")])).toEqual([]);
    expect(level(finishesOf([started("a")]))).toBe(1);
  });

  it("a first finish with Sets → Nivå 2; a zero-Set finish adds none", () => {
    const events = [started("a"), finished("a", 18), started("b"), finished("b", 0), started("c")];
    expect(finishesOf(events)).toEqual([
      { loggedSetCount: 18, finishedAt: "2026-12-11T11:00:00Z" },
      { loggedSetCount: 0, finishedAt: "2026-12-11T11:00:00Z" },
    ]);
    expect(level(finishesOf(events))).toBe(2);
  });

  it("ignores other event types (feedback)", () => {
    expect(finishesOf([{ type: "SessionFeedback", data: { sessionId: "a" } }])).toEqual([]);
  });
});
