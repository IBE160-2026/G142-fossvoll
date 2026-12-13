"use client";

import { useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { Segmented, type SegmentedOption } from "@/features/kit/Segmented";
import { Stepper } from "@/features/kit/Stepper";
import { EFFORT_RANGE, LMT_VALUES, parseEffort, type Effort, type EffortScale, type LmtValue } from "@/rules/effort-scale";
import { parseDecimal } from "@/rules/logging";

const LMT_OPTIONS: readonly SegmentedOption<LmtValue>[] = LMT_VALUES.map((id) => ({ id, label: ui[`logging.effort.${id}`] }));

export interface EffortField {
  scale: EffortScale | undefined;
  /** As held: "" (Ikke valgt), a typed number, or a Lett/middels/tung id. */
  text: string;
  setText: (next: string) => void;
  invalid: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** The rating, `{ effort: undefined }` when not chosen, or `undefined` after flagging a bad value. */
  check: () => { effort: Effort | undefined } | undefined;
  /** Back to "Ikke valgt" (after each log). */
  reset: () => void;
  flag: () => void;
}

/** The optional Innsats value of the Set being logged. It starts, and goes back to, "Ikke valgt". */
export function useEffortField(scale: EffortScale | undefined): EffortField {
  const [text, setText] = useState("");
  const [flagged, setFlagged] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const parsed = scale ? parseEffort(scale, text, parseDecimal) : { ok: true as const };
  return {
    scale,
    text,
    setText: (next) => {
      setText(next);
      setFlagged(false);
    },
    invalid: flagged && !parsed.ok,
    inputRef,
    flag: () => !parsed.ok && setFlagged(true),
    check: () => {
      if (!parsed.ok) {
        setFlagged(true);
        inputRef.current?.focus();
        return undefined;
      }
      return { effort: parsed.effort };
    },
    reset: () => {
      setText("");
      setFlagged(false);
    },
  };
}

/** The Innsats control in the shape of the chosen scale; nothing until the scale is known. */
export function EffortControl({ field }: { field: EffortField }) {
  const { scale } = field;
  if (!scale) return null;
  if (scale === "light-medium-heavy") {
    const selected = LMT_OPTIONS.find((o) => o.id === field.text)?.id;
    return (
      <Segmented
        className="mb-2"
        label={selected ? ui["logging.effort.label"] : ui["logging.effort.unset"]}
        options={LMT_OPTIONS}
        value={selected}
        onChange={field.setText}
      />
    );
  }
  const { min, max, step } = EFFORT_RANGE[scale];
  return (
    <div className="mb-2">
      <Stepper
        label={ui["logging.effort.label"]}
        unit={ui[`logging.effort.unit.${scale}`]}
        value={field.text}
        onValueChange={field.setText}
        step={step}
        min={min}
        max={max}
        startAtMin
        placeholder={ui["logging.effort.placeholder"]}
        valueText={(value) => format(ui[`logging.effort.valuetext.${scale}`], { value })}
        decreaseLabel={ui["logging.effort.decrease"]}
        increaseLabel={ui["logging.effort.increase"]}
        invalid={field.invalid}
        invalidText={ui["stepper.invalid"]}
        inputRef={field.inputRef}
        onBlur={field.flag}
      />
    </div>
  );
}
