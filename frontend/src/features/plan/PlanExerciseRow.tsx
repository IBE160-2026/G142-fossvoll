"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { CursorIcon, DownIcon, AlertIcon, UpIcon } from "@/features/kit/icons";
import { IconButton } from "@/features/kit/IconButton";
import { Stepper } from "@/features/kit/Stepper";
import { parseDecimal } from "@/rules/logging";
import { MAX_PLANNED_SETS, MIN_PLANNED_SETS, validPlannedSets } from "@/rules/workout-edit";

export const moveButtonId = (workoutId: string, exerciseId: string, direction: "up" | "down") =>
  `plan-move-${direction}-${workoutId}-${exerciseId}`;
export const removeButtonId = (workoutId: string, exerciseId: string) => `plan-remove-${workoutId}-${exerciseId}`;

interface PlanExerciseRowProps {
  workoutId: string;
  workoutName: string;
  exerciseId: string;
  name: string;
  /** "Benk med stang · " style caption start, or "". */
  equipment: string;
  plannedSets: number;
  first: boolean;
  last: boolean;
  /** The Workout's only Exercise: Fjern answers with the rule instead of asking. */
  only: boolean;
  onMove: (direction: "up" | "down") => void;
  /** Resolves true when the Exercise was removed. */
  onRemove: () => Promise<boolean>;
  onSets: (plannedSets: number) => void;
}

type Mode = "idle" | "confirm" | "rule";

/** One Exercise row in Plan: ↑ / ↓, Fjern (asks in place) and the planned-Set Stepper. */
export function PlanExerciseRow({
  workoutId,
  workoutName,
  exerciseId,
  name,
  equipment,
  plannedSets,
  first,
  last,
  only,
  onMove,
  onRemove,
  onSets,
}: PlanExerciseRowProps) {
  const [mode, setMode] = useState<Mode>("idle");
  const [text, setText] = useState(String(plannedSets));
  const [invalid, setInvalid] = useState(false);
  const restoreFocus = useRef(false);
  const setsInput = useRef<HTMLInputElement>(null);

  // The stored count is the truth; a write that shows up replaces what was typed, but not while
  // the User is typing in the field (a landing write must not eat the next digit).
  useEffect(() => {
    if (document.activeElement === setsInput.current) return;
    setText(String(plannedSets));
    setInvalid(false);
  }, [plannedSets]);

  useEffect(() => {
    if (mode === "confirm") document.getElementById(`plan-keep-${workoutId}-${exerciseId}`)?.focus();
    else if (mode === "rule") document.getElementById(`plan-ok-${workoutId}-${exerciseId}`)?.focus();
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      document.getElementById(removeButtonId(workoutId, exerciseId))?.focus();
    }
  }, [mode, workoutId, exerciseId]);

  const close = () => {
    restoreFocus.current = true;
    setMode("idle");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    close();
  };

  const changeSets = (value: string) => {
    setText(value);
    const parsed = parseDecimal(value);
    if (!validPlannedSets(parsed)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (parsed !== plannedSets) onSets(parsed);
  };

  const confirmRemove = async () => {
    if (!(await onRemove())) close();
  };

  if (mode !== "idle") {
    return (
      <li className="flex min-w-0 flex-col gap-2" onKeyDown={handleKeyDown}>
        {mode === "confirm" ? (
          <>
            <p className="type-body font-bold break-words">
              {format(ui["plan.remove.question"], { exercise: name, workout: workoutName })}
            </p>
            <div className="flex flex-wrap gap-2">
              <ButtonSecondary id={`plan-keep-${workoutId}-${exerciseId}`} onClick={close}>
                <CursorIcon scale={3} className="mr-1 inline-block" />
                {ui["plan.remove.keep"]}
              </ButtonSecondary>
              <ButtonSecondary onClick={() => void confirmRemove()}>{ui["plan.remove"]}</ButtonSecondary>
            </div>
          </>
        ) : (
          <>
            <p className="type-body flex items-start gap-2 break-words">
              <AlertIcon scale={2} className="mt-1 shrink-0" />
              {format(ui["plan.last.rule"], { exercise: name })}
            </p>
            <ButtonSecondary id={`plan-ok-${workoutId}-${exerciseId}`} className="self-start" onClick={close}>
              {ui["plan.last.ok"]}
            </ButtonSecondary>
          </>
        )}
      </li>
    );
  }

  const moveLabel = (direction: "up" | "down") =>
    format(ui[direction === "up" ? "plan.move-up" : "plan.move-down"], { exercise: name });

  return (
    <li className="flex min-w-0 flex-col gap-2">
      <div className="type-body min-w-0 break-words">
        {name}
        <span className="type-caption block">
          {equipment ? `${equipment} · ` : ""}
          {format(ui["plan.sets"], { n: plannedSets })}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <IconButton
          id={moveButtonId(workoutId, exerciseId, "up")}
          label={moveLabel("up")}
          icon={<UpIcon scale={3} />}
          aria-disabled={first || undefined}
          className={first ? "opacity-40" : undefined}
          onClick={() => !first && onMove("up")}
        />
        <IconButton
          id={moveButtonId(workoutId, exerciseId, "down")}
          label={moveLabel("down")}
          icon={<DownIcon scale={3} />}
          aria-disabled={last || undefined}
          className={last ? "opacity-40" : undefined}
          onClick={() => !last && onMove("down")}
        />
        <ButtonSecondary
          id={removeButtonId(workoutId, exerciseId)}
          aria-label={format(ui["plan.remove.label"], { exercise: name })}
          onClick={() => setMode(only ? "rule" : "confirm")}
        >
          {ui["plan.remove"]}
        </ButtonSecondary>
      </div>
      <Stepper
        label={format(ui["plan.sets.label"], { exercise: name })}
        unit={ui["plan.sets.unit"]}
        value={text}
        onValueChange={changeSets}
        step={1}
        min={MIN_PLANNED_SETS}
        max={MAX_PLANNED_SETS}
        valueText={(display) => format(ui["plan.sets.valuetext"], { value: display })}
        decreaseLabel={format(ui["plan.sets.decrease"], { exercise: name })}
        increaseLabel={format(ui["plan.sets.increase"], { exercise: name })}
        inputRef={setsInput}
        invalid={invalid}
        invalidText={ui["plan.sets.invalid"]}
        className="max-w-60"
      />
    </li>
  );
}
