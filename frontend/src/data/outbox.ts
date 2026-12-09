import { db, type EditableRecord, type EditableType, type OutboxEntry } from "./db";

/** The outbox entry for a written record: its envelope plus its own fields as `data`. */
export function toOutboxEntry(type: EditableType, record: EditableRecord): OutboxEntry {
  const { id, updatedAt, deviceId, deletedAt, schemaVersion, ...data } = record;
  return { id, type, schemaVersion, updatedAt, deviceId, deletedAt, data };
}

/** Appends an entry. Call it inside the record's own `rw` transaction. */
export async function appendOutbox(entry: OutboxEntry): Promise<number> {
  return db.outbox.add(entry);
}

/** Pending entries in write order. */
export async function listOutbox(): Promise<OutboxEntry[]> {
  return db.outbox.orderBy("seq").toArray();
}
