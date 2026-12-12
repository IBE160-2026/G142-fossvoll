"use client";

import { useEffect, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { updateWorkoutExercises, type Plan } from "@/data/plan";
import type { Workout, WorkoutExercise } from "@/data/db";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { ChoiceDialog } from "@/features/kit/ChoiceDialog";
import { CursorIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { DEFAULT_PLANNED_SETS, eligibleExercises } from "@/rules/split-options";
import { workoutName } from "@/rules/workout-name";

interface PlanEditorProps {
  plan: Plan;
  /** The ticked Equipment ids (none: any). */
  equipment: readonly string[];
  /** Buddy's line above the plan. */
  line: string;
  /** Move focus to the plan's heading on arrival (right after Velg). */
  focusOnMount: boolean;
  /** START ØKT (true) or "Til Hjem" (false); a rejection keeps the view so the next tap retries. */
  onFinish: (start: boolean) => Promise<void>;
}

const nameOf = (exerciseId: string) => content.exercises.find((e) => e.id === exerciseId)?.name ?? exerciseId;
const planName = (plan: Plan) => content.splits.find((s) => s.id === plan.split.templateId)?.name ?? "";
const nameOfWorkout = (w: Workout) => workoutName(w, content) ?? "";

/**
 * The chosen Split in Step 6: each Workout lists its Exercises with "Fjern" (asks first, and
 * is absent on a Workout's last Exercise) and "Legg til" (eligible Exercises not already in
 * it). Edits are `Workout` record writes. START ØKT and "Til Hjem" end onboarding.
 */
export function PlanEditor({ plan, equipment, line, focusOnMount, onFinish }: PlanEditorProps) {
  const announce = useStatus();
  const editing = useRef(false);
  const finishing = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [removing, setRemoving] = useState<{ workout: Workout; exerciseId: string } | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  // Where focus goes once the write shows in the live plan (the button that had it is gone).
  const pendingFocus = useRef<{ workoutId: string; done: (w: Workout) => boolean; target: string } | null>(null);

  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus();
  }, [focusOnMount]);

  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    const workout = plan.workouts.find((w) => w.id === pending.workoutId);
    if (!workout || !pending.done(workout)) return;
    pendingFocus.current = null;
    document.getElementById(pending.target)?.focus();
  }, [plan]);

  const edit = async (
    workout: Workout,
    update: (current: readonly WorkoutExercise[]) => WorkoutExercise[],
    done: (w: Workout) => boolean,
    target: string,
    message: string,
  ) => {
    if (editing.current) return;
    editing.current = true;
    pendingFocus.current = { workoutId: workout.id, done, target };
    try {
      await updateWorkoutExercises(workout.id, update);
      announce(message);
    } catch (cause: unknown) {
      // Nothing was written; the next tap retries.
      pendingFocus.current = null;
      console.error("RepRoute: could not edit the workout", cause);
    } finally {
      editing.current = false;
    }
  };

  const confirmRemove = () => {
    if (!removing) return;
    const { workout, exerciseId } = removing;
    setRemoving(null);
    void edit(
      workout,
      (current) => current.filter((e) => e.exerciseId !== exerciseId),
      (w) => !w.exercises.some((e) => e.exerciseId === exerciseId),
      `plan-workout-${workout.id}`,
      format(ui["onboarding.plan.removed"], { exercise: nameOf(exerciseId), workout: nameOfWorkout(workout) }),
    );
  };

  const add = (workout: Workout, exerciseId: string) => {
    setAdding(null);
    void edit(
      workout,
      (current) =>
        current.some((e) => e.exerciseId === exerciseId)
          ? [...current]
          : [...current, { exerciseId, plannedSets: DEFAULT_PLANNED_SETS }],
      (w) => w.exercises.some((e) => e.exerciseId === exerciseId),
      `plan-add-${workout.id}`,
      format(ui["onboarding.plan.added"], { exercise: nameOf(exerciseId), workout: nameOfWorkout(workout) }),
    );
  };

  const finish = async (start: boolean) => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      await onFinish(start);
    } catch (cause: unknown) {
      // Nothing was completed; the view stays and the next tap retries.
      console.error("RepRoute: could not finish onboarding", cause);
    } finally {
      finishing.current = false;
    }
  };

  return (
    <div className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[line]} />
      <h2 ref={headingRef} tabIndex={-1} className="type-body font-bold">
        {format(ui["onboarding.plan.editor.legend"], { split: planName(plan) })}
      </h2>
      {plan.workouts.map((workout) => {
        const last = workout.exercises.length <= 1;
        const options = eligibleExercises(
          workout.exercises.map((e) => e.exerciseId),
          equipment,
          content,
        );
        const open = adding === workout.id;
        return (
          <RpgBox as="section" key={workout.id} aria-labelledby={`plan-workout-${workout.id}`} className="flex flex-col gap-2 px-4 py-4">
            <h3 id={`plan-workout-${workout.id}`} tabIndex={-1} className="type-body font-bold">
              {nameOfWorkout(workout)}
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {workout.exercises.map((e) => (
                <li key={e.exerciseId} className="flex items-center justify-between gap-2">
                  <span className="type-body min-w-0 break-words">
                    {nameOf(e.exerciseId)}
                    <span className="type-caption block">{format(ui["onboarding.plan.sets"], { n: e.plannedSets })}</span>
                  </span>
                  {!last && (
                    <ButtonSecondary
                      aria-label={format(ui["onboarding.plan.remove.label"], {
                        exercise: nameOf(e.exerciseId),
                        workout: nameOfWorkout(workout),
                      })}
                      onClick={() => setRemoving({ workout, exerciseId: e.exerciseId })}
                    >
                      {ui["onboarding.plan.remove"]}
                    </ButtonSecondary>
                  )}
                </li>
              ))}
            </ul>
            <ButtonSecondary
              id={`plan-add-${workout.id}`}
              aria-expanded={open}
              aria-label={format(ui["onboarding.plan.add.label"], { workout: nameOfWorkout(workout) })}
              onClick={() => setAdding(open ? null : workout.id)}
            >
              {ui["onboarding.plan.add"]}
            </ButtonSecondary>
            {open && (
              <div role="group" aria-label={format(ui["onboarding.plan.add.legend"], { workout: nameOfWorkout(workout) })} className="flex flex-col gap-2">
                <p className="type-body font-bold">{format(ui["onboarding.plan.add.legend"], { workout: nameOfWorkout(workout) })}</p>
                {options.length === 0 ? (
                  <p className="type-caption">{ui["onboarding.plan.add.none"]}</p>
                ) : (
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {options.map((exercise) => (
                      <li key={exercise.id}>
                        <ButtonSecondary
                          className="w-full"
                          aria-label={format(ui["onboarding.plan.add.item"], { exercise: exercise.name })}
                          onClick={() => add(workout, exercise.id)}
                        >
                          {exercise.name}
                        </ButtonSecondary>
                      </li>
                    ))}
                  </ul>
                )}
                <ButtonSecondary onClick={() => setAdding(null)}>{ui["onboarding.plan.add.close"]}</ButtonSecondary>
              </div>
            )}
          </RpgBox>
        );
      })}
      <div className="flex flex-col gap-3">
        <ButtonPrimary onClick={() => void finish(true)}>
          <CursorIcon scale={3} className="mr-3 inline-block" />
          {ui["hjem.start"]}
        </ButtonPrimary>
        <ButtonSecondary onClick={() => void finish(false)}>{ui["onboarding.plan.home"]}</ButtonSecondary>
      </div>
      <ChoiceDialog
        open={removing !== null}
        question={format(ui["onboarding.plan.remove.question"], { exercise: removing ? nameOf(removing.exerciseId) : "" })}
        options={[
          { id: "keep", label: ui["onboarding.plan.remove.keep"], onSelect: () => setRemoving(null) },
          { id: "remove", label: ui["onboarding.plan.remove.confirm"], onSelect: confirmRemove },
        ]}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
