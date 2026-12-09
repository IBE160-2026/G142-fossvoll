import { db, type EditableRecord, type EditableType, type EventRecord, type OutboxEntry } from "./db";

/** The outbox entry for a written record: its envelope plus its own fields as `data`. */
export function toOutboxEntry(type: EditableType, record: EditableRecord): OutboxEntry {
  const { id, updatedAt, deviceId, deletedAt, schemaVersion, ...data } = record;
  return { id, type, schemaVersion, updatedAt, deviceId, deletedAt, data };
}

/**
 * The outbox entry for an event: its envelope with `occurredAt` as `updatedAt` and no
 * tombstone (events are never deleted).
 */
export function eventOutboxEntry(event: EventRecord): OutboxEntry {
  const { id, type, schemaVersion, occurredAt, deviceId, data } = event;
  return { id, type, schemaVersion, updatedAt: occurredAt, deviceId, deletedAt: null, data: { ...data } };
}

/** Appends an entry. Call it inside the record's own `rw` transaction. */
export async function appendOutbox(entry: OutboxEntry): Promise<number> {
  return db.outbox.add(entry);
}

/** Pending entries in write order. */
export async function listOutbox(): Promise<OutboxEntry[]> {
  return db.outbox.orderBy("seq").toArray();
}
