"use client";

import { useEffect, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import type { WorkoutExercise } from "@/data/db";
import { createOwnWorkout } from "@/data/plan";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { AlertIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { TextField } from "@/features/kit/TextField";
import {
  addExercise,
  MAX_OWN_NAME,
  moveExercise,
  removeExercise,
  setPlannedSets,
  validOwnWorkoutName,
} from "@/rules/workout-edit";
import { ExerciseLibrarySheet } from "./ExerciseLibrarySheet";
import {
  moveButtonId,
  PlanExerciseRow,
  removeButtonId,
} from "./PlanExerciseRow";

const DRAFT_ID = "draft";
const ADD_ID = `plan-add-${DRAFT_ID}`;

const exerciseName = (id: string) =>
  content.exercises.find((e) => e.id === id)?.name ?? id;

function equipmentName(exerciseId: string): string {
  const equipmentId = content.exercises.find(
    (e) => e.id === exerciseId,
  )?.equipmentId;
  return content.equipment.find((e) => e.id === equipmentId)?.name ?? "";
}

interface OwnWorkoutDraftProps {
  equipmentIds: readonly string[] | null;
  /** Saved: the new Workout's id. */
  onSaved: (workoutId: string) => void;
  onCancel: () => void;
}

/**
 * A new own Workout, built in place: name, Exercises (library sheet, the Plan row controls),
 * Lagre økt. Nothing is stored until it is saved.
 */
export function OwnWorkoutDraft({
  equipmentIds,
  onSaved,
  onCancel,
}: OwnWorkoutDraftProps) {
  const announce = useStatus();
  const [name, setName] = useState("");
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [nameError, setNameError] = useState(false);
  const [noExercises, setNoExercises] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const saving = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => nameRef.current?.focus(), []);

  const focusAfterRender = (id: string) =>
    setTimeout(() => document.getElementById(id)?.focus(), 0);

  const save = async () => {
    if (saving.current) return;
    const valid = validOwnWorkoutName(name);
    if (valid === null) {
      setNameError(true);
      nameRef.current?.focus();
      return;
    }
    if (exercises.length === 0) {
      setNoExercises(true);
      document.getElementById(ADD_ID)?.focus();
      return;
    }
    saving.current = true;
    try {
      const id = await createOwnWorkout({ name: valid, exercises });
      announce(format(ui["plan.own.saved"], { workout: valid }));
      onSaved(id);
    } catch (cause: unknown) {
      console.error("RepRoute: could not save the own workout", cause);
      setFailed(true);
    } finally {
      saving.current = false;
    }
  };

  const heading = name.trim() || ui["plan.own.draft.legend"];

  return (
    <RpgBox
      as="section"
      aria-label={ui["plan.own.draft.legend"]}
      className="flex flex-col gap-3 px-4 py-4"
    >
      <TextField
        label={ui["plan.own.name"]}
        value={name}
        inputRef={nameRef}
        autoComplete="off"
        maxLength={MAX_OWN_NAME}
        error={nameError ? ui["plan.own.name.error"] : undefined}
        onValueChange={(v) => {
          setName(v);
          if (nameError && validOwnWorkoutName(v) !== null) setNameError(false);
        }}
      />
      {exercises.length === 0 ? (
        <p className="type-body">{ui["plan.own.draft.empty"]}</p>
      ) : (
        <ul
          aria-label={format(ui["plan.exercises"], { workout: heading })}
          className="m-0 flex list-none flex-col gap-3 p-0"
        >
          {exercises.map((e, index) => {
            const label = exerciseName(e.exerciseId);
            const neighbour = exercises[index + 1] ?? exercises[index - 1];
            return (
              <PlanExerciseRow
                key={e.exerciseId}
                workoutId={DRAFT_ID}
                workoutName={heading}
                exerciseId={e.exerciseId}
                name={label}
                equipment={equipmentName(e.exerciseId)}
                plannedSets={e.plannedSets}
                first={index === 0}
                last={index === exercises.length - 1}
                only={exercises.length <= 1}
                onMove={(direction) => {
                  setExercises((cur) =>
                    moveExercise(cur, e.exerciseId, direction),
                  );
                  announce(
                    format(
                      ui[
                        direction === "up" ? "plan.moved-up" : "plan.moved-down"
                      ],
                      { exercise: label },
                    ),
                  );
                  focusAfterRender(
                    moveButtonId(DRAFT_ID, e.exerciseId, direction),
                  );
                }}
                onRemove={async () => {
                  setExercises((cur) => removeExercise(cur, e.exerciseId));
                  announce(
                    format(ui["plan.removed"], {
                      exercise: label,
                      workout: heading,
                    }),
                  );
                  focusAfterRender(
                    neighbour
                      ? removeButtonId(DRAFT_ID, neighbour.exerciseId)
                      : ADD_ID,
                  );
                  return true;
                }}
                onSets={(n) =>
                  setExercises((cur) => setPlannedSets(cur, e.exerciseId, n))
                }
              />
            );
          })}
        </ul>
      )}
      <ButtonSecondary
        id={ADD_ID}
        className="self-start"
        onClick={() => setSheetOpen(true)}
      >
        {ui["plan.add"]}
      </ButtonSecondary>
      {noExercises && exercises.length === 0 && (
        <p role="alert" className="type-body flex items-start gap-2">
          <AlertIcon scale={2} className="mt-1 shrink-0" />
          {ui["plan.own.no-exercises"]}
        </p>
      )}
      {failed && (
        <p role="alert" className="type-body flex items-start gap-2">
          <AlertIcon scale={2} className="mt-1 shrink-0" />
          {ui["plan.own.save-failed"]}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <ButtonSecondary onClick={() => void save()}>
          {ui["plan.own.save"]}
        </ButtonSecondary>
        <ButtonSecondary onClick={onCancel}>
          {ui["plan.own.cancel"]}
        </ButtonSecondary>
      </div>
      <ExerciseLibrarySheet
        open={sheetOpen}
        workoutName={heading}
        inWorkout={exercises.map((e) => e.exerciseId)}
        equipmentIds={equipmentIds}
        returnFocusId={ADD_ID}
        onClose={() => setSheetOpen(false)}
        onAdd={async (exerciseId) => {
          setExercises((cur) => addExercise(cur, exerciseId));
          setNoExercises(false);
          announce(
            format(ui["library.added"], {
              exercise: exerciseName(exerciseId),
              workout: heading,
            }),
          );
          setSheetOpen(false);
          return true;
        }}
      />
    </RpgBox>
  );
}
