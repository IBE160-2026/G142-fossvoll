import { describe, expect, it } from "vitest";
import { nextWorkout } from "./rotation";
import {
  openSession,
  toRotationHistory,
  type SessionEvent,
  type SessionFinishedEvent,
  type SessionSnapshot,
  type SessionStartedEvent,
} from "./session";

const snapshot = (workoutId: string, overrides: Partial<SessionSnapshot> = {}): SessionSnapshot => ({
  workoutId,
  templateId: "workout.full-body-a",
  source: "rotation",
  localStartDate: "2026-12-09",
  timeZone: "Europe/Oslo",
  exercises: [{ exerciseId: "exercise.bench-press-barbell", plannedSets: 3, equipmentId: "equipment.barbell-bench" }],
  ...overrides,
});

const started = (id: string, occurredAt: string, workoutId = "w-a", overrides: Partial<SessionSnapshot> = {}): SessionStartedEvent => ({
  id,
  type: "SessionStarted",
  occurredAt,
  data: snapshot(workoutId, overrides),
});

const finished = (id: string, finishedAt: string, loggedSetCount = 0): SessionFinishedEvent => ({
  id,
  type: "SessionFinished",
  occurredAt: finishedAt,
  data: { loggedSetCount, finishedAt },
});

describe("openSession", () => {
  it("none without events", () => {
    expect(openSession([])).toBeUndefined();
  });

  it("an unfinished start is open, with its snapshot", () => {
    const start = started("s1", "2026-12-09T18:00:00.000Z");
    expect(openSession([start])).toEqual({ id: "s1", startedAt: start.occurredAt, snapshot: start.data });
  });

  it("a finished Session is not open", () => {
    const events: SessionEvent[] = [started("s1", "2026-12-09T18:00:00.000Z"), finished("s1", "2026-12-09T18:05:00.000Z")];
    expect(openSession(events)).toBeUndefined();
  });

  it("the newest unfinished start wins, whatever the event order", () => {
    const events: SessionEvent[] = [
      started("s3", "2026-12-09T20:00:00.000Z"),
      started("s1", "2026-12-09T18:00:00.000Z"),
      started("s2", "2026-12-09T19:00:00.000Z"),
    ];
    expect(openSession(events)?.id).toBe("s3");
    expect(openSession([...events, finished("s3", "2026-12-09T20:30:00.000Z")])?.id).toBe("s2");
  });

  it("ties on occurredAt go to the larger (later UUIDv7) id", () => {
    const at = "2026-12-09T18:00:00.000Z";
    expect(openSession([started("0193-b", at), started("0193-a", at)])?.id).toBe("0193-b");
  });

  it("a finish only closes the Session with its own id", () => {
    const events: SessionEvent[] = [started("s1", "2026-12-09T18:00:00.000Z"), finished("other", "2026-12-09T18:05:00.000Z")];
    expect(openSession(events)?.id).toBe("s1");
  });
});

describe("toRotationHistory", () => {
  it("maps starts and their finishes onto RotationSession", () => {
    const events: SessionEvent[] = [
      started("s1", "2026-12-08T18:00:00.000Z", "w-a"),
      finished("s1", "2026-12-08T19:00:00.000Z", 12),
      started("s2", "2026-12-09T18:00:00.000Z", "w-b", { source: "switch" }),
    ];
    expect(toRotationHistory(events)).toEqual([
      { workoutId: "w-a", source: "rotation", finishedAt: "2026-12-08T19:00:00.000Z", loggedSetCount: 12 },
      { workoutId: "w-b", source: "switch", finishedAt: null, loggedSetCount: 0 },
    ]);
  });

  it("a zero-Set finish keeps the next Workout as A; one with Sets advances it to B", () => {
    const A = { id: "w-a", position: 0 };
    const B = { id: "w-b", position: 1 };
    const zero: SessionEvent[] = [started("s1", "2026-12-09T18:00:00.000Z"), finished("s1", "2026-12-09T18:01:00.000Z", 0)];
    expect(nextWorkout([A, B], toRotationHistory(zero))).toBe(A);
    const open: SessionEvent[] = [started("s1", "2026-12-09T18:00:00.000Z")];
    expect(nextWorkout([A, B], toRotationHistory(open))).toBe(A);
    const done: SessionEvent[] = [started("s1", "2026-12-09T18:00:00.000Z"), finished("s1", "2026-12-09T19:00:00.000Z", 3)];
    expect(nextWorkout([A, B], toRotationHistory(done))).toBe(B);
  });
});
