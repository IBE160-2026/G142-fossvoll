import type { OutboxEntry } from "@/data/db";
import type { PullPage, PulledRecord, PushResult, WireRecord } from "@/api/sync";

/** Everything the engine touches, so it can run against fakes. */
export interface SyncDeps {
  /** The app token, or `null` when there is none to use (no account, or the login ran out). */
  token(): Promise<string | null>;
  /** The server turned the token down: the device flags the login as expired. */
  onUnauthorized(): Promise<void>;
  takeBatch(limit: number): Promise<OutboxEntry[]>;
  ack(seqs: number[]): Promise<void>;
  push(token: string, records: WireRecord[]): Promise<PushResult[]>;
  pull(token: string, cursor: number): Promise<PullPage>;
  apply(records: PulledRecord[]): Promise<void>;
  getCursor(): Promise<number>;
  setCursor(cursor: number): Promise<void>;
  markSynced(at: string): Promise<void>;
  now(): string;
}

/** Changes pushed per request. */
export const PUSH_BATCH = 100;

export interface SyncEngine {
  /**
   * Asks for a sync. One run at a time: a trigger during a run makes it go once more when it
   * is done, so a change saved mid-run is not left waiting. Resolves when the engine is idle:
   * `true` when the last run finished, `false` when it stopped (no account, offline, a
   * failure). Never throws: a failure is quiet and the next trigger tries again.
   */
  trigger(): Promise<boolean>;
}

const toWire = (entry: OutboxEntry): WireRecord => ({
  id: entry.id,
  type: entry.type,
  schemaVersion: entry.schemaVersion,
  updatedAt: entry.updatedAt,
  deviceId: entry.deviceId,
  deletedAt: entry.deletedAt,
  data: entry.data,
});

/** Push the outbox in batches, then pull from the stored cursor into `apply` (AD-7). */
async function runOnce(deps: SyncDeps): Promise<boolean> {
  const token = await deps.token();
  if (!token) return false;

  // Push: an entry leaves the outbox once the server has answered for it.
  for (;;) {
    const batch = await deps.takeBatch(PUSH_BATCH);
    if (batch.length === 0) break;
    await deps.push(token, batch.map(toWire));
    await deps.ack(batch.map((entry) => entry.seq as number));
  }

  // Pull: apply each page, then move the cursor past it.
  let cursor = await deps.getCursor();
  for (;;) {
    const page = await deps.pull(token, cursor);
    await deps.apply(page.records);
    if (page.cursor !== cursor) {
      cursor = page.cursor;
      await deps.setCursor(cursor);
    }
    if (!page.more || page.records.length === 0) break;
  }
  await deps.markSynced(deps.now());
  return true;
}

const isApiError = (cause: unknown): cause is Error => cause instanceof Error && cause.name === "ApiError";

export function createSyncEngine(deps: SyncDeps): SyncEngine {
  let running: Promise<boolean> | null = null;
  let again = false;

  const loop = async (): Promise<boolean> => {
    let ok = false;
    do {
      again = false;
      try {
        ok = await runOnce(deps);
      } catch (cause: unknown) {
        // Offline or a server error: nothing is announced; the next trigger retries. A refused
        // login is flagged, and the engine makes no further request until the User signs in.
        if (isApiError(cause)) {
          if ((cause as { code?: string }).code === "unauthorized") await deps.onUnauthorized();
        } else {
          console.error("RepRoute: sync failed", cause);
        }
        return false;
      }
    } while (again);
    return ok;
  };

  return {
    trigger() {
      again = true;
      if (!running) {
        running = loop().finally(() => {
          running = null;
        });
      }
      return running;
    },
  };
}
