// The Gym Room's MachineStations from a Session snapshot. Pure: no React, no Dexie, no network.
import { setNumber, type LoggedSet } from "./logging";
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

/** A tag's (and each Exercise's) state in the room: done ✓, the NESTE one, or later. */
export type ProgressState = "done" | "next" | "later";

/** Done: its live Sets in this Session reached its planned Sets (extra Sets still count). */
export function exerciseDone(exercise: Pick<StationExercise, "exerciseId" | "plannedSets">, sets: readonly LoggedSet[]): boolean {
  return setNumber(sets, exercise.exerciseId) >= exercise.plannedSets;
}

/** A station is done when all its Exercises are. */
export function stationDone(station: Pick<MachineStation, "exercises">, sets: readonly LoggedSet[]): boolean {
  return station.exercises.every((e) => exerciseDone(e, sets));
}

/**
 * The next Exercise: the first not-done one in Workout order (it may be at a station already
 * visited); `undefined` when all are done (or the snapshot is empty).
 */
export function nextExercise(
  snapshot: { exercises: readonly SnapshotExercise[] },
  sets: readonly LoggedSet[],
): StationExercise | undefined {
  const index = snapshot.exercises.findIndex((e) => !exerciseDone(e, sets));
  if (index < 0) return undefined;
  const { exerciseId, plannedSets } = snapshot.exercises[index];
  return { exerciseId, plannedSets, number: index + 1 };
}

/** One Exercise's state: done, the next one (by its Workout number), or later. */
export function exerciseState(
  exercise: StationExercise,
  sets: readonly LoggedSet[],
  nextNumber: number | undefined,
): ProgressState {
  if (exerciseDone(exercise, sets)) return "done";
  return exercise.number === nextNumber ? "next" : "later";
}

/** A station tag's state: done when all its Exercises are, next when it holds the next one, else later. */
export function stationState(
  station: MachineStation,
  sets: readonly LoggedSet[],
  nextNumber: number | undefined,
): ProgressState {
  if (stationDone(station, sets)) return "done";
  return station.exercises.some((e) => e.number === nextNumber) ? "next" : "later";
}

/**
 * The 1-based number of the next Exercise ("Øvelse n av N") and the total. `next` is
 * undefined when every Exercise is done (or the snapshot is empty).
 */
export function sessionProgress(
  snapshot: { exercises: readonly SnapshotExercise[] },
  sets: readonly LoggedSet[],
): { next: number | undefined; total: number } {
  return { next: nextExercise(snapshot, sets)?.number, total: snapshot.exercises.length };
}

/**
 * The Exercise a station's tag shows: the sheet's Exercise while its sheet is open there
 * (`activeExerciseId`); else the first not-done one there in Workout order; when all are
 * done, the last one.
 */
export function stationCurrentExercise(
  station: MachineStation,
  sets: readonly LoggedSet[],
  activeExerciseId?: string,
): StationExercise {
  const active = activeExerciseId && station.exercises.find((e) => e.exerciseId === activeExerciseId);
  if (active) return active;
  return station.exercises.find((e) => !exerciseDone(e, sets)) ?? station.exercises[station.exercises.length - 1];
}

/** How many of a station's Exercises are not done (what the Edge chips count). */
export function notDoneCount(station: Pick<MachineStation, "exercises">, sets: readonly LoggedSet[]): number {
  return station.exercises.filter((e) => !exerciseDone(e, sets)).length;
}
