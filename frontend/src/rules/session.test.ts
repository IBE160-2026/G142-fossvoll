import { describe, expect, it } from "vitest";
import { nextWorkout } from "./rotation";
import {
  currentOpenSession,
  openSession,
  staleSessions,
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

describe("AD-18 state: open, stale, finished", () => {
  const h = (n: number) => n * 3600_000;
  const t0 = Date.parse("2026-12-10T08:00:00.000Z");
  const at = (ms: number) => new Date(t0 + ms);
  const ev = [started("a", "2026-12-10T08:00:00.000Z")];

  it("open within 4 h, stale after (exactly 4 h is not stale)", () => {
    expect(currentOpenSession(ev, new Map(), at(h(4) - 1))?.id).toBe("a");
    expect(currentOpenSession(ev, new Map(), at(h(4)))?.id).toBe("a");
    expect(currentOpenSession(ev, new Map(), at(h(4) + 1))).toBeUndefined();
    expect(staleSessions(ev, new Map(), at(h(4)))).toEqual([]);
    expect(staleSessions(ev, new Map(), at(h(4) + 1)).map((s) => s.id)).toEqual(["a"]);
  });

  it("a Set's activity (logged or edited) keeps it open", () => {
    const activity = new Map([["a", "2026-12-10T12:30:00.000Z"]]);
    expect(currentOpenSession(ev, activity, at(h(8)))?.id).toBe("a");
    expect(currentOpenSession(ev, activity, at(h(9)))).toBeUndefined();
    expect(staleSessions(ev, activity, at(h(9)))[0].lastActivityAt).toBe("2026-12-10T12:30:00.000Z");
  });

  it("a stale Session without Sets reports its start as last activity", () => {
    expect(staleSessions(ev, new Map(), at(h(5)))[0].lastActivityAt).toBe("2026-12-10T08:00:00.000Z");
  });

  it("finished is neither open nor stale", () => {
    const done = [...ev, finished("a", "2026-12-10T09:00:00.000Z", 2)];
    expect(currentOpenSession(done, new Map(), at(h(1)))).toBeUndefined();
    expect(staleSessions(done, new Map(), at(h(50)))).toEqual([]);
  });

  it("at most one is open: the newest; older unfinished ones are stale at once", () => {
    const two = [started("a", "2026-12-10T08:00:00.000Z"), started("b", "2026-12-10T09:00:00.000Z")];
    expect(currentOpenSession(two, new Map(), at(h(2)))?.id).toBe("b");
    expect(staleSessions(two, new Map(), at(h(2))).map((s) => s.id)).toEqual(["a"]);
    expect(staleSessions(two, new Map(), at(h(10))).map((s) => s.id)).toEqual(["b", "a"]);
  });

  it("a stale Session with a Set still counts as started in its start Week (the rotation sees it unfinished)", () => {
    const rows = toRotationHistory(ev);
    expect(rows).toEqual([{ workoutId: "w-a", source: "rotation", finishedAt: null, loggedSetCount: 0 }]);
    expect(ev[0].data.localStartDate).toBe("2026-12-09");
  });
});

describe("a merge of two devices' Sessions (Story 6.3)", () => {
  const phone = [started("p1", "2026-12-10T08:00:00.000Z", "w-a")];
  const laptop = [started("l1", "2026-12-10T09:00:00.000Z", "w-b")];
  const now = new Date("2026-12-10T09:30:00.000Z");

  it("leaves one open Session, the newest, and the older one stale at once, in either order", () => {
    for (const merged of [[...phone, ...laptop], [...laptop, ...phone]]) {
      expect(currentOpenSession(merged, new Map(), now)?.id).toBe("l1");
      expect(staleSessions(merged, new Map(), now).map((s) => s.id)).toEqual(["p1"]);
    }
  });

  it("a finish made on the other device closes that Session everywhere", () => {
    const merged = [...phone, ...laptop, finished("l1", "2026-12-10T09:20:00.000Z", 3)];
    expect(currentOpenSession(merged, new Map(), now)?.id).toBe("p1");
    expect(staleSessions(merged, new Map(), now)).toEqual([]);
  });
});
