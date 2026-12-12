"use client";

import { cx } from "./cx";
import { CheckIcon } from "./icons";

interface ChipProps {
  /** The visible text; also the accessible name. */
  label: string;
  /** On or off. */
  pressed: boolean;
  onToggle: () => void;
  className?: string;
}

/**
 * A Chip: an independent on/off toggle (`aria-pressed`), at least 44 px tall. On = mint with
 * a ticked box (☑), off = an empty box (☐), so the state is never colour alone. Put a group of
 * them in a `fieldset` with a visible `legend`.
 */
export function Chip({ label, pressed, onToggle, className }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cx("chip px-box px-outline inline-flex items-center gap-2 px-3 py-1", className)}
      onClick={onToggle}
    >
      <span className="chip-box shrink-0" aria-hidden="true">
        {pressed && <CheckIcon scale={2} />}
      </span>
      <span className="chip-label min-w-0 break-words">{label}</span>
    </button>
  );
}
