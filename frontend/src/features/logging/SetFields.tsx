"use client";

import { useRef, useState } from "react";
import type { RefObject } from "react";
import ui from "@content/ui.nb.json";
import { format, kgStepOf } from "@/content";
import { Stepper } from "@/features/kit/Stepper";
import {
  formatDecimal,
  MAX_KG,
  parseDecimal,
  REPS_STEP,
  validateSet,
  validKg,
  validReps,
  type SetField,
  type SetValues,
} from "@/rules/logging";

const typed = (values: SetValues) => ({ kg: formatDecimal(values.weightKg), reps: formatDecimal(values.reps) });

export interface SetFields {
  /** Whether the fields have values yet (the prefill may still be loading). */
  ready: boolean;
  kg: string;
  reps: string;
  setKg: (next: string) => void;
  setReps: (next: string) => void;
  kgInvalid: boolean;
  repsInvalid: boolean;
  flagKg: () => void;
  flagReps: () => void;
  kgRef: RefObject<HTMLInputElement | null>;
  repsRef: RefObject<HTMLInputElement | null>;
  /** Validates what is typed: the values, or `undefined` after flagging the bad fields and focusing the first. */
  check: () => SetValues | undefined;
  /** Fills the fields with these values and clears any "Sjekk tallet". */
  reset: (values: SetValues) => void;
}

/**
 * The kg and reps fields as typed. `initial` fills them once it arrives (later changes never
 * overwrite what is typed). "Sjekk tallet" shows only once a field was left invalid or a
 * save was tried, never while typing; a valid value clears it at once.
 */
export function useSetFields(initial: SetValues | undefined): SetFields {
  const [values, setValues] = useState(() => (initial ? typed(initial) : null));
  if (values === null && initial) setValues(typed(initial));
  const kg = values?.kg ?? "";
  const reps = values?.reps ?? "";
  const kgRef = useRef<HTMLInputElement>(null);
  const repsRef = useRef<HTMLInputElement>(null);

  const kgValid = validKg(parseDecimal(kg));
  const repsValid = validReps(parseDecimal(reps));
  const [flagged, setFlagged] = useState<Record<SetField, boolean>>({ weightKg: false, reps: false });
  const flag = (field: SetField, on: boolean) => setFlagged((f) => (f[field] === on ? f : { ...f, [field]: on }));

  return {
    ready: values !== null,
    kg,
    reps,
    setKg: (next) => {
      setValues((v) => v && { ...v, kg: next });
      if (validKg(parseDecimal(next))) flag("weightKg", false);
    },
    setReps: (next) => {
      setValues((v) => v && { ...v, reps: next });
      if (validReps(parseDecimal(next))) flag("reps", false);
    },
    kgInvalid: flagged.weightKg && !kgValid,
    repsInvalid: flagged.reps && !repsValid,
    flagKg: () => !kgValid && flag("weightKg", true),
    flagReps: () => !repsValid && flag("reps", true),
    kgRef,
    repsRef,
    check: () => {
      const result = validateSet({ weightKg: kg, reps });
      if (result.ok) return result.values;
      for (const field of result.invalid) flag(field, true);
      (result.invalid[0] === "weightKg" ? kgRef : repsRef).current?.focus();
      return undefined;
    },
    reset: (next) => {
      setValues(typed(next));
      setFlagged({ weightKg: false, reps: false });
    },
  };
}

/**
 * The kg and reps Steppers (kg steps by the Equipment's step, reps by 1). `suggestedKg` (a
 * progression nudge) tags the kg value "ny!" while it equals the suggestion.
 */
export function SetSteppers({ fields, equipmentId, suggestedKg }: { fields: SetFields; equipmentId: string; suggestedKg?: number }) {
  const isNew = suggestedKg !== undefined && parseDecimal(fields.kg) === suggestedKg;
  return (
    <div className="stepper-pair mt-3 mb-2">
      <Stepper
        label={ui["stepper.kg.label"]}
        unit={ui["stepper.kg.unit"]}
        value={fields.kg}
        onValueChange={fields.setKg}
        step={kgStepOf(equipmentId)}
        min={0}
        max={MAX_KG}
        valueText={(value) => format(ui[isNew ? "stepper.kg.valuetext.new" : "stepper.kg.valuetext"], { value })}
        tag={isNew ? ui["stepper.new-tag"] : undefined}
        decreaseLabel={ui["stepper.kg.decrease"]}
        increaseLabel={ui["stepper.kg.increase"]}
        invalid={fields.kgInvalid}
        invalidText={ui["stepper.invalid"]}
        inputRef={fields.kgRef}
        onBlur={fields.flagKg}
      />
      <Stepper
        label={ui["stepper.reps.label"]}
        unit={ui["stepper.reps.unit"]}
        value={fields.reps}
        onValueChange={fields.setReps}
        step={REPS_STEP}
        min={1}
        valueText={(value) => format(ui["stepper.reps.valuetext"], { value })}
        decreaseLabel={ui["stepper.reps.decrease"]}
        increaseLabel={ui["stepper.reps.increase"]}
        invalid={fields.repsInvalid}
        invalidText={ui["stepper.invalid"]}
        inputRef={fields.repsRef}
        onBlur={fields.flagReps}
      />
    </div>
  );
}
