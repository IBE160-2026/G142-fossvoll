import { pullRecords, pushRecords } from "@/api/sync";
import { markAuthExpired, usableToken } from "@/data/account";
import { ackOutbox, applyRemote, getSyncCursor, markSynced, setSyncCursor, takeOutboxBatch } from "@/data/sync-store";
import { createSyncEngine } from "./engine";

/** The app's one sync engine, wired to the device's data and the API. */
export const syncEngine = createSyncEngine({
  token: () => usableToken(),
  onUnauthorized: markAuthExpired,
  takeBatch: takeOutboxBatch,
  ack: ackOutbox,
  push: pushRecords,
  pull: pullRecords,
  apply: applyRemote,
  getCursor: getSyncCursor,
  setCursor: setSyncCursor,
  markSynced,
  now: () => new Date().toISOString(),
});
