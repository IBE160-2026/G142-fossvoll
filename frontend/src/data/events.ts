import { v7 as uuidv7 } from "uuid";
import { db, SCHEMA_VERSION, type EventDataMap, type EventRecord, type EventType } from "./db";
import { getDeviceId } from "./device";
import { appendOutbox, eventOutboxEntry } from "./outbox";

/**
 * Appends one immutable event and its outbox entry in one `rw` transaction. Called inside
 * the caller's own transaction it joins it (that scope must include `events`, `outbox` and
 * `deviceSettings`), so the event commits or rolls back with the caller's other writes.
 * `id` defaults to a new UUIDv7; a `SessionFinished` passes its Session's id. An event of
 * the same type and id already stored makes it reject (nothing is written).
 */
export async function appendEvent<T extends EventType>(
  type: T,
  data: EventDataMap[T],
  occurredAt: string = new Date().toISOString(),
  id: string = uuidv7(),
): Promise<EventRecord<T>> {
  const deviceId = await getDeviceId();
  return db.transaction("rw", db.events, db.outbox, async () => {
    const event: EventRecord<T> = {
      id,
      type,
      occurredAt,
      deviceId,
      schemaVersion: SCHEMA_VERSION,
      data,
    };
    await db.events.add(event as EventRecord);
    await appendOutbox(eventOutboxEntry(event as EventRecord));
    return event;
  });
}

/** Every event of a type, in `occurredAt` order. */
export async function listEvents<T extends EventType>(type: T): Promise<EventRecord<T>[]> {
  return (await db.events.where("type").equals(type).sortBy("occurredAt")) as EventRecord<T>[];
}
