// The Gym Room's MachineStations from a Session snapshot. Pure: no React, no Dexie, no network.
import type { SnapshotExercise } from "./session";

/** One Exercise at a station, with its 1-based number in the Workout. */
export interface StationExercise {
  exerciseId: string;
  plannedSets: number;
  /** 1-based position in the Workout ("øvelse n av N"). */
  number: number;
}

/** One MachineStation: an Equipment type and the Exercises done on it, in Workout order. */
export interface MachineStation {
  equipmentId: string;
  exercises: StationExercise[];
}

/**
 * One station per Equipment type, ordered by the Workout position of each type's first
 * Exercise. Exercises on the same Equipment share its station.
 */
export function stations(snapshot: { exercises: readonly SnapshotExercise[] }): MachineStation[] {
  const byEquipment = new Map<string, MachineStation>();
  snapshot.exercises.forEach(({ exerciseId, plannedSets, equipmentId }, i) => {
    let station = byEquipment.get(equipmentId);
    if (!station) {
      station = { equipmentId, exercises: [] };
      byEquipment.set(equipmentId, station);
    }
    station.exercises.push({ exerciseId, plannedSets, number: i + 1 });
  });
  return [...byEquipment.values()];
}

/**
 * The 1-based number of the next Exercise to do ("Øvelse n av N") and the total. With no
 * Sets logged yet (until Story 1.7) the next is always Exercise 1. `next` is undefined for
 * an empty snapshot.
 */
export function sessionProgress(snapshot: { exercises: readonly SnapshotExercise[] }): {
  next: number | undefined;
  total: number;
} {
  const total = snapshot.exercises.length;
  return { next: total > 0 ? 1 : undefined, total };
}

/**
 * The Exercise a station's tag shows: its first unlogged one. With no Sets logged yet
 * (until Story 1.7) that is always its first Exercise.
 */
export function stationCurrentExercise(station: MachineStation): StationExercise {
  return station.exercises[0];
}
