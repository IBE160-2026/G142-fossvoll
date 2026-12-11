import type { Table } from "dexie";
import { stampEditable } from "./clock";
import { db, SCHEMA_VERSION, type EditableRecord, type EditableType, type RecordData } from "./db";
import { getDeviceId } from "./device";
import { appendOutbox, toOutboxEntry } from "./outbox";

/** A record's own fields, without the envelope (`id`, `updatedAt`, `deviceId`, …). */
export function recordData<T extends EditableRecord>(record: T): RecordData<T> {
  const data: Partial<T> = { ...record };
  for (const key of ["id", "updatedAt", "deviceId", "deletedAt", "schemaVersion"] as const) delete data[key];
  return data as RecordData<T>;
}

interface WriteEditableOptions<T extends EditableRecord> {
  table: Table<T, string>;
  type: EditableType;
  id: string;
  /** The record's next fields from the previous record; `undefined` means no write. */
  build: (prev: T | undefined) => RecordData<T> | undefined;
  /** Writes a tombstone: `deletedAt` gets this write's `updatedAt` (the row is kept). */
  tombstone?: boolean;
}

/**
 * Writes one editable record and its outbox entry in one `rw` transaction. Stamps
 * `updatedAt`, `deviceId` and `schemaVersion`, and keeps `deletedAt` (or, with `tombstone`,
 * sets it to this write's `updatedAt`). Throwing in `build` writes nothing. Resolves only
 * after the commit; if anything throws, neither is stored and the promise rejects.
 * Returns the stored record (the previous one when `build` made no change).
 */
export async function writeEditable<T extends EditableRecord>({
  table,
  type,
  id,
  build,
  tombstone = false,
}: WriteEditableOptions<T>): Promise<T | undefined> {
  const deviceId = await getDeviceId();
  return db.transaction("rw", table, db.outbox, async () => {
    const prev = await table.get(id);
    const data = build(prev);
    if (data === undefined) return prev;
    const updatedAt = stampEditable(prev?.updatedAt);
    const record = {
      ...data,
      id,
      updatedAt,
      deviceId,
      deletedAt: tombstone ? updatedAt : (prev?.deletedAt ?? null),
      schemaVersion: SCHEMA_VERSION,
    } as T;
    await table.put(record);
    await appendOutbox(toOutboxEntry(type, record));
    return record;
  });
}
