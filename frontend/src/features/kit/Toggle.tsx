"use client";

import { useId } from "react";
import ui from "@content/ui.nb.json";
import { cx } from "./cx";

interface ToggleProps {
  /** The setting's name; the switch's accessible name, and clicking it flips the switch. */
  label: string;
  /** An optional line under the label, read as the switch's description. */
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  className?: string;
}

/**
 * A Toggle: a pixel switch (`role="switch"`, `aria-checked`) with "På" or "Av" printed beside it,
 * so the state is never colour alone. Off = beige track, knob left; on = teal track, knob right.
 * The label is on the left, with an optional sub-line. It applies at once (no save button).
 * The hit area is at least 44 px tall.
 */
export function Toggle({ label, hint, checked, onChange, className }: ToggleProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={cx("toggle-row flex items-center justify-between gap-3", className)}>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="type-body block [overflow-wrap:anywhere]">
          {label}
        </label>
        {hint && (
          <p id={hintId} className="type-caption">
            {hint}
          </p>
        )}
      </div>
      <span aria-hidden="true" className="toggle-state type-caption shrink-0">
        {checked ? ui["toggle.on"] : ui["toggle.off"]}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={hint ? hintId : undefined}
        className="toggle-hit shrink-0"
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-track px-box px-outline" aria-hidden="true">
          <span className="toggle-knob" />
        </span>
      </button>
    </div>
  );
}
