import type { Table } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type EditableRecord, type EventRecord, type EventType, type OutboxEntry } from "./db";
import { getDeviceSetting, setDeviceSetting, useDeviceSetting } from "./device-settings";

/** A record or event from the server, as `applyRemote` takes it (the pull envelope). */
export interface RemoteRecord {
  id: string;
  type: string;
  schemaVersion: number;
  updatedAt: string;
  deviceId: string;
  deletedAt: string | null;
  data: Record<string, unknown>;
}

const EVENT_TYPES: readonly EventType[] = [
  "SessionStarted",
  "SessionFinished",
  "GoalChange",
  "SplitChosen",
  "NudgeAnswer",
  "SessionFeedback",
];

const isEventType = (type: string): type is EventType => (EVENT_TYPES as readonly string[]).includes(type);

/** The table of each editable type; a type this version does not know is skipped. */
function editableTable(type: string): Table<EditableRecord, string> | undefined {
  const tables: Record<string, Table<EditableRecord, string>> = {
    UserSettings: db.userSettings as unknown as Table<EditableRecord, string>,
    BuddyLook: db.buddyLook as unknown as Table<EditableRecord, string>,
    RoomColors: db.roomColors as unknown as Table<EditableRecord, string>,
    Split: db.splits as unknown as Table<EditableRecord, string>,
    Workout: db.workouts as unknown as Table<EditableRecord, string>,
    Set: db.sets as unknown as Table<EditableRecord, string>,
  };
  return Object.hasOwn(tables, type) ? tables[type] : undefined;
}

/** Last-write-wins: the later `updatedAt`, a tie to the larger `deviceId`. Equal means no win. */
function remoteWins(remote: RemoteRecord, local: EditableRecord): boolean {
  const a = Date.parse(remote.updatedAt);
  const b = Date.parse(local.updatedAt);
  if (a !== b) return a > b;
  return remote.deviceId > local.deviceId;
}

/**
 * Applies what a pull brought, in one transaction, and never writes the outbox (AR-10): an
 * editable replaces the local one only if it wins, an event is added only if absent, and a
 * type this version does not know is left out. This device's own earlier writes come back as
 * equals and change nothing.
 */
export async function applyRemote(records: readonly RemoteRecord[]): Promise<void> {
  await db.transaction("rw", [db.userSettings, db.buddyLook, db.roomColors, db.splits, db.workouts, db.sets, db.events], async () => {
    for (const remote of records) {
      const table = editableTable(remote.type);
      if (table) {
        const local = await table.get(remote.id);
        if (local && !remoteWins(remote, local)) continue;
        await table.put({
          ...remote.data,
          id: remote.id,
          updatedAt: remote.updatedAt,
          deviceId: remote.deviceId,
          deletedAt: remote.deletedAt,
          schemaVersion: remote.schemaVersion,
        } as EditableRecord);
      } else if (isEventType(remote.type)) {
        if (await db.events.get([remote.type, remote.id])) continue;
        await db.events.add({
          id: remote.id,
          type: remote.type,
          occurredAt: remote.updatedAt,
          deviceId: remote.deviceId,
          schemaVersion: remote.schemaVersion,
          data: remote.data,
        } as EventRecord);
      }
    }
  });
}

/** The oldest pending changes, in write order. */
export function takeOutboxBatch(limit: number): Promise<OutboxEntry[]> {
  return db.outbox.orderBy("seq").limit(limit).toArray();
}

/** Removes the entries the server has answered for. */
export async function ackOutbox(seqs: readonly number[]): Promise<void> {
  await db.outbox.bulkDelete([...seqs]);
}

export async function getSyncCursor(): Promise<number> {
  return (await getDeviceSetting("syncCursor")) ?? 0;
}

export async function setSyncCursor(cursor: number): Promise<void> {
  await setDeviceSetting("syncCursor", cursor);
}

export async function markSynced(at: string): Promise<void> {
  await setDeviceSetting("lastSyncedAt", at);
}

/** How many changes wait to be pushed, once. */
export function outboxCount(): Promise<number> {
  return db.outbox.count();
}

/** How many changes wait to be pushed: `undefined` while loading. */
export function useOutboxCount(): number | undefined {
  return useLiveQuery(() => db.outbox.count(), []);
}

/** When the last sync finished: `undefined` while loading, `null` when it never has. */
export function useLastSyncedAt(): string | null | undefined {
  return useDeviceSetting("lastSyncedAt");
}
