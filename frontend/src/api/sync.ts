import { getJson, postJson } from "./client";

/** One record or event on the wire (AD-7); `userId` is set by the server, never sent. */
export interface WireRecord {
  id: string;
  type: string;
  schemaVersion: number;
  updatedAt: string;
  deviceId: string;
  deletedAt: string | null;
  data: Record<string, unknown>;
}

/** What the server did with one pushed record. */
export type PushStatus = "stored" | "duplicate" | "stale" | "rejected";

export interface PushResult {
  id: string;
  type: string;
  status: PushStatus;
}

export interface PulledRecord extends WireRecord {
  userId: string;
  seq: number;
}

export interface PullPage {
  records: PulledRecord[];
  /** The cursor to ask from next time. */
  cursor: number;
  more: boolean;
}

export async function pushRecords(token: string, records: WireRecord[]): Promise<PushResult[]> {
  return (await postJson<{ results: PushResult[] }>("/api/sync/push", { records }, token)).results;
}

export function pullRecords(token: string, cursor: number): Promise<PullPage> {
  return getJson<PullPage>(`/api/sync/pull?cursor=${cursor}`, token);
}
