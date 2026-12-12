"use client";

import { useId, useRef } from "react";
import type { KeyboardEvent } from "react";
import { cx } from "./cx";
import { CursorIcon } from "./icons";

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  /** The question, shown over the group and its accessible name. */
  label: string;
  options: readonly SegmentedOption<T>[];
  /** The selected option; none until the User picks one. */
  value: T | undefined;
  onChange: (value: T) => void;
  /** The question is already shown by a `legend` around the group: keep it as the accessible name only. */
  labelHidden?: boolean;
  className?: string;
}

/**
 * A row of 2–4 equal options, one at most selected: a `radiogroup` of `radio` buttons with
 * `aria-checked`. The selected one is mint with the ▶ cursor (never colour alone). One tab
 * stop (the selected option, or the first); the arrow keys move and select, wrapping round;
 * Home and End go to the ends. Each option is at least 44 px tall.
 */
export function Segmented<T extends string>({ label, options, value, onChange, labelHidden = false, className }: SegmentedProps<T>) {
  const labelId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = options.findIndex((o) => o.id === value);
  const tabStop = current >= 0 ? current : 0;

  const select = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.id);
    refs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = options.length - 1;
    let next: number | undefined;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === undefined) return;
    event.preventDefault();
    select(next);
  };

  return (
    <div className={cx("segmented", className)}>
      <p id={labelId} className={labelHidden ? "sr-only" : "type-body mb-2"}>
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="segmented-group px-box px-outline m-1 grid grid-flow-col auto-cols-fr">
        {options.map((option, i) => {
          const checked = i === current;
          return (
            <button
              key={option.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={i === tabStop ? 0 : -1}
              className="segmented-option flex min-h-(--segmented-min-height) min-w-0 items-center justify-center gap-1 px-1 py-1 text-center"
              onClick={() => select(i)}
              onKeyDown={(event) => handleKeyDown(event, i)}
            >
              {checked && <CursorIcon scale={2} className="shrink-0" />}
              <span className="min-w-0 break-words">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
