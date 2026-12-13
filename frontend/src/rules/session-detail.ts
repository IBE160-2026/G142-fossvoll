// Økt-detalj: a finished Session's Sets grouped by Exercise (UX-DR35). Pure: no React, no Dexie.
import type { SnapshotExercise } from "./session";

/** The Set fields Økt-detalj reads. */
export interface DetailSetInput {
  id: string;
  exerciseId: string;
  loggedAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface DetailSet<T extends DetailSetInput> {
  /** 1-based: the n-th live Set of its Exercise in the Session, oldest first. */
  n: number;
  /** Changed after it was logged. */
  edited: boolean;
  set: T;
}

export interface DetailGroup<T extends DetailSetInput> {
  exerciseId: string;
  /** From the Session snapshot; `undefined` for an Exercise outside it. */
  equipmentId: string | undefined;
  sets: DetailSet<T>[];
}

/**
 * The live Sets of a Session by Exercise: the snapshot's Exercises in their order (those with
 * a Set), then any other Exercise by its first Set. Within a group oldest first (UUIDv7 ids sort
 * by time) and numbered from 1, so deleting a Set renumbers the later ones. A zero-Set Session
 * gives no group.
 */
export function setGroups<T extends DetailSetInput>(
  exercises: readonly Pick<SnapshotExercise, "exerciseId" | "equipmentId">[],
  sets: readonly T[],
): DetailGroup<T>[] {
  const live = sets.filter((s) => !s.deletedAt).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const order = new Map<string, string | undefined>();
  for (const e of exercises) if (!order.has(e.exerciseId)) order.set(e.exerciseId, e.equipmentId);
  for (const s of live) if (!order.has(s.exerciseId)) order.set(s.exerciseId, undefined);
  const groups: DetailGroup<T>[] = [];
  for (const [exerciseId, equipmentId] of order) {
    const own = live.filter((s) => s.exerciseId === exerciseId);
    if (own.length === 0) continue;
    groups.push({ exerciseId, equipmentId, sets: own.map((set, i) => ({ n: i + 1, edited: set.updatedAt > set.loggedAt, set })) });
  }
  return groups;
}
