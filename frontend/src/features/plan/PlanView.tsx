"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import type { Workout, WorkoutExercise } from "@/data/db";
import { useLatestEquipment } from "@/data/goals";
import { updateWorkoutExercises, usePlan } from "@/data/plan";
import { useSessionEvents } from "@/data/session";
import { ExerciseLibrarySheet } from "./ExerciseLibrarySheet";
import { OwnWorkoutDraft } from "./OwnWorkoutDraft";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { useStatus } from "@/features/kit/StatusRegion";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { buddyLine } from "@/rules/buddy-line";
import { nextWorkout } from "@/rules/rotation";
import { toRotationHistory } from "@/rules/session";
import { addExercise, moveExercise, removeExercise, setPlannedSets } from "@/rules/workout-edit";
import { workoutName } from "@/rules/workout-name";
import { moveButtonId, PlanExerciseRow, removeButtonId } from "./PlanExerciseRow";

const addButtonId = (workoutId: string) => `plan-add-${workoutId}`;

const exerciseName = (id: string) => content.exercises.find((e) => e.id === id)?.name ?? id;

/** "Benk med stang" or "" for an Exercise or Equipment the content does not know. */
function equipmentName(exerciseId: string): string {
  const equipmentId = content.exercises.find((e) => e.id === exerciseId)?.equipmentId;
  return content.equipment.find((e) => e.id === equipmentId)?.name ?? "";
}

/** "Endre mål": opens the full-screen goals flow. */
function ChangeGoalsButton() {
  const router = useRouter();
  return (
    <ButtonSecondary className="self-start" onClick={() => router.push("/endre-mal")}>
      {ui["plan.change-goals"]}
    </ButtonSecondary>
  );
}

/**
 * Plan: the active Split, its Workouts with their Exercises, the rotation's "Neste" tag and
 * "Dine økter". Exercises can be moved, removed and given another planned Set count; never a
 * way to start a Session.
 */
export function PlanView() {
  const plan = usePlan();
  const sessionEvents = useSessionEvents();
  const announce = useStatus();
  const [drafting, setDrafting] = useState(false);
  const [sheetWorkoutId, setSheetWorkoutId] = useState<string | null>(null);
  const equipmentIds = useLatestEquipment();
  // The Workout whose "Legg til øvelse" focus returns to once the sheet has closed.
  const [lastSheetId, setLastSheetId] = useState("");
  const inFlight = useRef<Promise<unknown> | null>(null);
  // Where focus goes once the write shows in the live plan.
  const pendingFocus = useRef<{ workoutId: string; done: (exercises: readonly WorkoutExercise[]) => boolean; target: string } | null>(
    null,
  );

  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending || !plan) return;
    const workout = plan.workouts.find((w) => w.id === pending.workoutId);
    if (!workout || !pending.done(workout.exercises)) return;
    pendingFocus.current = null;
    document.getElementById(pending.target)?.focus();
  }, [plan]);

  /** One edit at a time (`queue`: a Set count waits for the one in flight instead of being dropped). Resolves true when written. */
  const edit = async (
    workoutId: string,
    update: (current: readonly WorkoutExercise[]) => WorkoutExercise[],
    after?: { done: (exercises: readonly WorkoutExercise[]) => boolean; target: string; message: string },
    queue = false,
  ): Promise<boolean> => {
    if (inFlight.current) {
      if (!queue) return false;
      await inFlight.current.catch(() => undefined);
    }
    if (after) pendingFocus.current = { workoutId, done: after.done, target: after.target };
    const run = updateWorkoutExercises(workoutId, update);
    inFlight.current = run;
    try {
      await run;
      if (after) announce(after.message);
      return true;
    } catch (cause: unknown) {
      // Nothing was written; the next tap retries.
      pendingFocus.current = null;
      console.error("RepRoute: could not edit the workout", cause);
      return false;
    } finally {
      if (inFlight.current === run) inFlight.current = null;
    }
  };

  const heading = (
    <h1 tabIndex={-1} className="type-sheet-title">
      {ui["screen.plan.title"]}
    </h1>
  );

  // One wrapper in every state, so the heading keeps focus when the plan loads.
  const frame = (children: ReactNode) => (
    <div className="flex flex-col gap-(--spacing-card-gap)">
      {heading}
      {children}
    </div>
  );

  // Loading: the heading only.
  if (plan === undefined) return frame(null);

  if (plan === null || plan.workouts.length === 0) {
    return frame(
      <>
        <SpeechBox pages={[buddyLine(content.buddyLines, "plan-empty") ?? ""]} />
        <ChangeGoalsButton />
      </>,
    );
  }

  const next = sessionEvents ? nextWorkout(plan.workouts, toRotationHistory(sessionEvents)) : undefined;
  const sheetWorkout = [...plan.workouts, ...plan.ownWorkouts].find((w) => w.id === sheetWorkoutId);
  const splitName = content.splits.find((s) => s.id === plan.split.templateId)?.name ?? "";

  const workoutCard = (workout: Workout) => (
          <li key={workout.id}>
            <RpgBox as="section" aria-labelledby={`plan-workout-${workout.id}`} className="flex flex-col gap-2 px-4 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={`plan-workout-${workout.id}`} className="type-body font-bold">
                  {workoutName(workout, content) ?? ""}
                </h2>
                {next?.id === workout.id && (
                  <span className="px-box px-outline type-pixel-label px-2 pb-1 uppercase">
                    <span aria-hidden="true">{ui["plan.next"]}</span>
                    <span className="sr-only">{ui["plan.next.sr"]}</span>
                  </span>
                )}
              </div>
              <ul aria-label={format(ui["plan.exercises"], { workout: workoutName(workout, content) ?? "" })} className="m-0 flex list-none flex-col gap-3 p-0">
                {workout.exercises.map((e, index) => {
                  const list = workout.exercises;
                  const name = exerciseName(e.exerciseId);
                  const wName = workoutName(workout, content) ?? "";
                  const move = (direction: "up" | "down") => {
                    const to = direction === "up" ? index - 1 : index + 1;
                    void edit(
                      workout.id,
                      (current) => moveExercise(current, e.exerciseId, direction),
                      {
                        done: (xs) => xs[to]?.exerciseId === e.exerciseId,
                        target: moveButtonId(workout.id, e.exerciseId, direction),
                        message: format(ui[direction === "up" ? "plan.moved-up" : "plan.moved-down"], { exercise: name }),
                      },
                    );
                  };
                  const neighbour = list[index + 1] ?? list[index - 1];
                  return (
                    <PlanExerciseRow
                      key={e.exerciseId}
                      workoutId={workout.id}
                      workoutName={wName}
                      exerciseId={e.exerciseId}
                      name={name}
                      equipment={equipmentName(e.exerciseId)}
                      plannedSets={e.plannedSets}
                      first={index === 0}
                      last={index === list.length - 1}
                      only={list.length <= 1}
                      onMove={move}
                      onRemove={() =>
                        edit(
                          workout.id,
                          (current) => removeExercise(current, e.exerciseId),
                          {
                            done: (xs) => !xs.some((x) => x.exerciseId === e.exerciseId),
                            target: neighbour ? removeButtonId(workout.id, neighbour.exerciseId) : "",
                            message: format(ui["plan.removed"], { exercise: name, workout: wName }),
                          },
                        )
                      }
                      onSets={(n) => void edit(workout.id, (current) => setPlannedSets(current, e.exerciseId, n), undefined, true)}
                    />
                  );
                })}
              </ul>
              <ButtonSecondary
                id={addButtonId(workout.id)}
                aria-label={format(ui["plan.add.label"], { workout: workoutName(workout, content) ?? "" })}
                className="self-start"
                onClick={() => {
                  setLastSheetId(workout.id);
                  setSheetWorkoutId(workout.id);
                }}
              >
                {ui["plan.add"]}
              </ButtonSecondary>
            </RpgBox>
          </li>
  );

  return frame(
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-body min-w-0 font-bold break-words">{splitName}</p>
        <ChangeGoalsButton />
      </div>
      <ul aria-label={ui["plan.workouts"]} className="m-0 flex list-none flex-col gap-(--spacing-card-gap) p-0">
        {plan.workouts.map((workout) => workoutCard(workout))}
      </ul>
      <ExerciseLibrarySheet
        open={sheetWorkout !== undefined}
        workoutName={sheetWorkout ? (workoutName(sheetWorkout, content) ?? "") : ""}
        inWorkout={sheetWorkout?.exercises.map((e) => e.exerciseId) ?? []}
        equipmentIds={equipmentIds}
        returnFocusId={addButtonId(lastSheetId)}
        onClose={() => setSheetWorkoutId(null)}
        onAdd={async (exerciseId) => {
          if (!sheetWorkout) return false;
          const wName = workoutName(sheetWorkout, content) ?? "";
          // The sheet stays open for more; Lukk returns focus to "Legg til øvelse".
          const ok = await edit(sheetWorkout.id, (current) => addExercise(current, exerciseId), {
            done: (xs) => xs.some((x) => x.exerciseId === exerciseId),
            target: "",
            message: format(ui["library.added"], { exercise: exerciseName(exerciseId), workout: wName }),
          });
          return ok;
        }}
      />
      <section aria-labelledby="plan-own-heading" className="flex flex-col gap-2">
        <h2 id="plan-own-heading" className="type-body font-bold">
          {ui["plan.own.heading"]}
        </h2>
        {plan.ownWorkouts.length === 0 && !drafting && <p className="type-body">{ui["plan.own.empty"]}</p>}
        {plan.ownWorkouts.length > 0 && (
          <ul aria-label={ui["plan.own.heading"]} className="m-0 flex list-none flex-col gap-(--spacing-card-gap) p-0">
            {plan.ownWorkouts.map((workout) => workoutCard(workout))}
          </ul>
        )}
        {drafting ? (
          <OwnWorkoutDraft
            equipmentIds={equipmentIds}
            onCancel={() => {
              setDrafting(false);
              setTimeout(() => document.getElementById("plan-own-create")?.focus(), 0);
            }}
            onSaved={(id) => {
              setDrafting(false);
              setTimeout(() => document.getElementById(addButtonId(id))?.focus(), 150);
            }}
          />
        ) : (
          <ButtonSecondary id="plan-own-create" className="self-start" onClick={() => setDrafting(true)}>
            {ui["plan.own.create"]}
          </ButtonSecondary>
        )}
      </section>
    </>,
  );
}
