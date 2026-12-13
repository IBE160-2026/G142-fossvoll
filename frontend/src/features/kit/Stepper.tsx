"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import type { KeyboardEvent, MouseEvent, PointerEvent, Ref } from "react";
import { formatDecimal, parseDecimal, stepValue } from "@/rules/logging";
import { cx } from "./cx";
import { AlertIcon, MinusIcon, PlusIcon } from "./icons";

/** Holding − or + repeats after this long… */
export const STEPPER_HOLD_DELAY_MS = 400;
/** …and then this often. */
export const STEPPER_HOLD_REPEAT_MS = 100;

interface StepperProps {
  /** Accessible name of the group and the value, e.g. "Kilo". */
  label: string;
  /** Visible unit under the value, sentence case (shown in caps), e.g. "kg". */
  unit: string;
  /** The value as typed ("62,5"); may be empty or invalid while the User types. */
  value: string;
  onValueChange: (value: string) => void;
  /** What − / + and the arrow keys change it by. */
  step: number;
  min: number;
  /** Omit for no upper bound. */
  max?: number;
  /** The value as read out, from its display form: "62,5" → "62,5 kilo". */
  valueText: (display: string) => string;
  decreaseLabel: string;
  increaseLabel: string;
  /** Shows "!" + `invalidText` and sets `aria-invalid`. */
  invalid?: boolean;
  invalidText: string;
  inputRef?: Ref<HTMLInputElement>;
  /** An empty (unanswered) value moves to `min` on the first − or +, instead of one step from it. */
  startAtMin?: boolean;
  /** A small tag at the value's top-right corner ("ny!" on a suggested value); decorative, the value text says it. */
  tag?: string;
  /** Shown in the empty field (e.g. "Ikke valgt"). */
  placeholder?: string;
  /** The value field lost focus (e.g. to show an invalid state only then). */
  onBlur?: () => void;
  className?: string;
}

/**
 * A number with − / + (Pikselstua Stepper): a cream well, 44 px bevelled buttons, the value
 * in an `<input inputmode="decimal">` with spinbutton semantics. − / + and the arrow keys
 * step it; holding a button repeats after 400 ms, every 100 ms. Typing accepts a decimal
 * comma or point. An invalid value shows "!" and an inline line, never a red state.
 */
export function Stepper({
  label,
  unit,
  value,
  onValueChange,
  step,
  min,
  max = Number.POSITIVE_INFINITY,
  valueText,
  decreaseLabel,
  increaseLabel,
  invalid = false,
  invalidText,
  inputRef,
  startAtMin = false,
  placeholder,
  tag,
  onBlur,
  className,
}: StepperProps) {
  const errorId = useId();
  // The latest value, also between renders while a hold repeats.
  const current = useRef(value);
  const change = useRef(onValueChange);
  useLayoutEffect(() => {
    current.current = value;
    change.current = onValueChange;
  });

  const hold = useRef<{
    timer?: ReturnType<typeof setTimeout>;
    repeat?: ReturnType<typeof setInterval>;
    repeated: boolean;
    /** Released by pointerup: its click (which follows, even after a touch's pointerleave) is spent. */
    up?: boolean;
  } | null>(null);
  const stopTimers = () => {
    clearTimeout(hold.current?.timer);
    clearInterval(hold.current?.repeat);
  };
  useEffect(() => () => stopTimers(), []);

  const stepBy = (delta: number) => {
    const from = parseDecimal(current.current);
    const next = formatDecimal(
      startAtMin && !Number.isFinite(from) ? min : stepValue(from, delta, min, max),
    );
    current.current = next;
    change.current(next);
  };

  const press = (event: PointerEvent<HTMLButtonElement>, delta: number) => {
    if (event.button !== 0) return;
    stopTimers();
    const state: NonNullable<typeof hold.current> = { repeated: false };
    state.timer = setTimeout(() => {
      state.repeated = true;
      stepBy(delta);
      state.repeat = setInterval(() => stepBy(delta), STEPPER_HOLD_REPEAT_MS);
    }, STEPPER_HOLD_DELAY_MS);
    hold.current = state;
  };
  const release = () => {
    stopTimers();
    if (hold.current) hold.current.up = true;
  };
  // Leaving or cancelled without a release: no click follows, so forget the hold.
  const abandon = () => {
    stopTimers();
    if (!hold.current?.up) hold.current = null;
  };
  // A tap (or Enter / Space) steps once on click; after a hold that repeated, its click is spent.
  const click = (event: MouseEvent<HTMLButtonElement>, delta: number) => {
    event.preventDefault();
    // A keyboard click (detail 0) always steps.
    const repeated = event.detail !== 0 && hold.current?.repeated;
    stopTimers();
    hold.current = null;
    if (!repeated) stepBy(delta);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    stepBy(event.key === "ArrowUp" ? step : -step);
  };

  // On leaving the field a readable value is shown the way the User reads it ("62.5" → "62,5").
  const handleBlur = () => {
    const parsed = parseDecimal(value);
    if (Number.isFinite(parsed) && formatDecimal(parsed) !== value) onValueChange(formatDecimal(parsed));
    onBlur?.();
  };

  const parsed = parseDecimal(value);
  const readable = Number.isFinite(parsed);
  const buttonClass = "stepper-button px-box px-outline px-bevel px-press grid shrink-0 place-items-center select-none";

  return (
    <div className={cx("stepper-field min-w-0", className)}>
      <div role="group" aria-label={label} className="stepper px-box px-outline px-inset flex items-center p-1">
        <button
          type="button"
          aria-label={decreaseLabel}
          className={buttonClass}
          onPointerDown={(event) => press(event, -step)}
          onPointerUp={release}
          onPointerLeave={abandon}
          onPointerCancel={abandon}
          onClick={(event) => click(event, -step)}
          onContextMenu={(event) => event.preventDefault()}
        >
          <MinusIcon scale={3} />
        </button>
        <div className="relative flex min-w-0 flex-1 flex-col items-center">
          {tag && (
            <span className="stepper-tag px-box px-outline absolute -top-2 right-0 px-1" aria-hidden="true">
              {tag}
            </span>
          )}
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            role="spinbutton"
            aria-label={label}
            aria-valuenow={readable ? parsed : undefined}
            aria-valuetext={readable ? valueText(formatDecimal(parsed)) : undefined}
            aria-valuemin={min}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? errorId : undefined}
            className="stepper-input"
            value={value}
            placeholder={placeholder}
            onChange={(event) => onValueChange(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
          />
          <span className="stepper-unit uppercase" aria-hidden="true">
            {unit}
          </span>
        </div>
        <button
          type="button"
          aria-label={increaseLabel}
          className={buttonClass}
          onPointerDown={(event) => press(event, step)}
          onPointerUp={release}
          onPointerLeave={abandon}
          onPointerCancel={abandon}
          onClick={(event) => click(event, step)}
          onContextMenu={(event) => event.preventDefault()}
        >
          <PlusIcon scale={3} />
        </button>
      </div>
      {invalid && (
        <p id={errorId} className="stepper-error mt-2 flex items-center gap-2">
          <AlertIcon scale={2} className="stepper-error-icon shrink-0" />
          {invalidText}
        </p>
      )}
    </div>
  );
}
