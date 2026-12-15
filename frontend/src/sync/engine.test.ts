import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/api/client";
import type { PullPage, PulledRecord, PushResult, WireRecord } from "@/api/sync";
import type { OutboxEntry } from "@/data/db";
import { createSyncEngine, PUSH_BATCH, type SyncDeps } from "./engine";

afterEach(() => vi.restoreAllMocks());

const entry = (seq: number): OutboxEntry => ({
  seq,
  id: `r${seq}`,
  type: "Set",
  schemaVersion: 1,
  updatedAt: "2026-12-14T09:00:00.000Z",
  deviceId: "d",
  deletedAt: null,
  data: { n: seq },
});

const pulled = (seq: number): PulledRecord => ({ ...entry(seq), userId: "u", seq });

/** Fakes with an in-memory outbox, a server log and a cursor. */
function setup(over: Partial<SyncDeps> = {}, entries = 0) {
  const outbox = Array.from({ length: entries }, (_, i) => entry(i + 1));
  const state = { unauthorized: 0, cursor: 0, synced: [] as string[], applied: [] as PulledRecord[], pushed: [] as WireRecord[][] };
  const pages: PullPage[] = [{ records: [], cursor: 0, more: false }];
  const deps: SyncDeps = {
    token: async () => "tok",
    onUnauthorized: async () => {
      state.unauthorized++;
    },
    takeBatch: async (limit) => outbox.slice(0, limit),
    ack: async (seqs) => {
      for (const seq of seqs) outbox.splice(outbox.findIndex((e) => e.seq === seq), 1);
    },
    push: async (_t, records): Promise<PushResult[]> => {
      state.pushed.push(records);
      return records.map((r) => ({ id: r.id, type: r.type, status: "stored" as const }));
    },
    pull: async () => pages.shift() ?? { records: [], cursor: state.cursor, more: false },
    apply: async (records) => {
      state.applied.push(...records);
    },
    getCursor: async () => state.cursor,
    setCursor: async (c) => {
      state.cursor = c;
    },
    markSynced: async (at) => {
      state.synced.push(at);
    },
    now: () => "2026-12-14T12:00:00.000Z",
    ...over,
  };
  return { deps, outbox, state, pages, engine: createSyncEngine(deps) };
}

describe("sync engine", () => {
  it("does nothing without an account", async () => {
    const push = vi.fn();
    const { engine, state } = setup({ token: async () => null, push }, 3);
    await expect(engine.trigger()).resolves.toBe(false);
    expect(push).not.toHaveBeenCalled();
    expect(state.synced).toEqual([]);
  });

  it("pushes the outbox in batches of 100 and empties it", async () => {
    const { engine, outbox, state } = setup({}, 250);
    await expect(engine.trigger()).resolves.toBe(true);
    expect(state.pushed.map((b) => b.length)).toEqual([PUSH_BATCH, PUSH_BATCH, 50]);
    expect(outbox).toEqual([]);
    expect(state.synced).toEqual(["2026-12-14T12:00:00.000Z"]);
  });

  it("sends the envelope without the outbox's own sequence number", async () => {
    const { engine, state } = setup({}, 1);
    await engine.trigger();
    expect(state.pushed[0][0]).toEqual({
      id: "r1",
      type: "Set",
      schemaVersion: 1,
      updatedAt: "2026-12-14T09:00:00.000Z",
      deviceId: "d",
      deletedAt: null,
      data: { n: 1 },
    });
  });

  it("removes an entry the server answered for, whatever the answer", async () => {
    const { engine, outbox } = setup(
      {
        push: async (_t, records) => records.map((r) => ({ id: r.id, type: r.type, status: "rejected" as const })),
      },
      2,
    );
    await engine.trigger();
    expect(outbox).toEqual([]);
  });

  it("pulls page after page, applies each and moves the cursor", async () => {
    const { engine, state, pages } = setup();
    pages.length = 0;
    pages.push(
      { records: [pulled(1), pulled(2)], cursor: 2, more: true },
      { records: [pulled(3)], cursor: 3, more: false },
    );
    await engine.trigger();
    expect(state.applied.map((r) => r.seq)).toEqual([1, 2, 3]);
    expect(state.cursor).toBe(3);
  });

  it("stops quietly on a failed push: nothing is removed, no pull, not marked synced", async () => {
    const pull = vi.fn();
    const { engine, outbox, state } = setup(
      { push: async () => Promise.reject(new ApiError("network", 0, "No connection")), pull },
      3,
    );
    await expect(engine.trigger()).resolves.toBe(false);
    expect(outbox).toHaveLength(3);
    expect(pull).not.toHaveBeenCalled();
    expect(state.synced).toEqual([]);
  });

  it("a 401 flags the login as expired, stops, and keeps the cursor and the outbox", async () => {
    const { engine, state, outbox } = setup(
      { push: async () => Promise.reject(new ApiError("unauthorized", 401, "x")) },
      3,
    );
    state.cursor = 7;
    await expect(engine.trigger()).resolves.toBe(false);
    expect(state.unauthorized).toBe(1);
    expect(state.cursor).toBe(7);
    expect(outbox).toHaveLength(3);
    expect(state.synced).toEqual([]);
  });

  it("a refused pull flags it too", async () => {
    const { engine, state } = setup({ pull: async () => Promise.reject(new ApiError("unauthorized", 401, "x")) });
    await expect(engine.trigger()).resolves.toBe(false);
    expect(state.unauthorized).toBe(1);
  });

  it("a 429 is quiet, keeps the outbox, and the next trigger tries again", async () => {
    let refuse = true;
    const { engine, state, outbox } = setup(
      {
        push: async (_t, records) => {
          if (refuse) throw new ApiError("too_many_requests", 429, "x");
          return records.map((r) => ({ id: r.id, type: r.type, status: "stored" as const }));
        },
      },
      2,
    );
    expect(await engine.trigger()).toBe(false);
    expect(outbox).toHaveLength(2);
    expect(state.unauthorized).toBe(0);
    refuse = false;
    expect(await engine.trigger()).toBe(true);
    expect(outbox).toHaveLength(0);
  });

  it("offline and server errors never flag the login", async () => {
    const { engine, state } = setup({ pull: async () => Promise.reject(new ApiError("network", 0, "x")) });
    await engine.trigger();
    const second = setup({ pull: async () => Promise.reject(new ApiError("internal_error", 500, "x")) });
    await second.engine.trigger();
    expect(state.unauthorized + second.state.unauthorized).toBe(0);
  });

  it("with no usable token it makes no request at all, and resumes from the stored cursor once there is one", async () => {
    let token: string | null = null;
    const pull = vi.fn(async () => ({ records: [], cursor: 7, more: false }));
    const push = vi.fn(async (_t: string, records: WireRecord[]) => records.map((r) => ({ id: r.id, type: r.type, status: "stored" as const })));
    const { engine, state } = setup({ token: async () => token, pull, push }, 2);
    state.cursor = 7;
    await expect(engine.trigger()).resolves.toBe(false);
    expect(pull).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    token = "fresh";
    await expect(engine.trigger()).resolves.toBe(true);
    expect(pull).toHaveBeenCalledWith("fresh", 7);
    expect(push.mock.calls[0][1]).toHaveLength(2);
  });

  it("keeps the old cursor when applying a page fails", async () => {
    const { engine, state, pages } = setup({ apply: async () => Promise.reject(new Error("disk")) });
    vi.spyOn(console, "error").mockImplementation(() => {});
    pages.length = 0;
    pages.push({ records: [pulled(1)], cursor: 1, more: false });
    await engine.trigger();
    expect(state.cursor).toBe(0);
  });

  it("logs a failure that is not an API error, and still never throws", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { engine } = setup({ takeBatch: async () => Promise.reject(new Error("db")) });
    await expect(engine.trigger()).resolves.toBe(false);
    expect(log).toHaveBeenCalled();
  });

  it("does not log an API failure (offline is not an error)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { engine } = setup({ pull: async () => Promise.reject(new ApiError("network", 0, "x")) });
    await engine.trigger();
    expect(log).not.toHaveBeenCalled();
  });

  it("does not loop on a pull that says more but brings nothing", async () => {
    const { engine, pages } = setup();
    pages.length = 0;
    pages.push({ records: [], cursor: 0, more: true });
    await expect(engine.trigger()).resolves.toBe(true);
  });

  it("runs one at a time, and a trigger during a run makes it go once more", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    const { engine } = setup({
      token: async () => {
        calls++;
        if (calls === 1) await gate;
        return "tok";
      },
    });
    const first = engine.trigger();
    const second = engine.trigger();
    const third = engine.trigger();
    expect(second).toBe(first);
    expect(third).toBe(first);
    release();
    await first;
    expect(calls).toBe(2);
    // Idle again: a new trigger starts a fresh run.
    await engine.trigger();
    expect(calls).toBe(3);
  });
});
