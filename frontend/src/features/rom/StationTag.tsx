import type { CSSProperties, MouseEvent } from "react";
import { CheckIcon } from "@/features/kit/icons";
import type { ProgressState } from "@/rules/stations";

interface StationTagProps {
  /** The 1-based Workout number of the Exercise it shows. */
  number: number;
  /** The Exercise it shows (the sheet's while open there, else the first not-done one, else the last). */
  exercise: string;
  /** Full accessible name, e.g. "Benkpress, øvelse 1 av 6, neste" or "…, ferdig". */
  label: string;
  /** The station's spot key ("station-0"), so a sheet collapse can focus it. */
  spot: string;
  /**
   * done: all its Exercises done (mint tag, ✓ in the badge); next: it holds the NESTE
   * Exercise (the next badge colour); later: anything else.
   */
  state: ProgressState;
  /** Shared by several Exercises: a second tag edge shows 6 px behind it. */
  shared: boolean;
  style?: CSSProperties;
  /** A tap, click or Enter: Buddy walks to the station. */
  onActivate: () => void;
}

/**
 * A MachineStation tag: a cream, focusable button (≥ 44 px) with the number badge and the
 * Exercise. Activating it (tap, click or Enter) focuses it and walks Buddy there.
 */
export function StationTag({ number, exercise, label, spot, state, shared, style, onActivate }: StationTagProps) {
  const activate = (event: MouseEvent<HTMLButtonElement>) => {
    // Safari does not focus a button on click; focus keeps the tag the keyboard's place.
    event.currentTarget.focus();
    onActivate();
  };
  return (
    <span className="station-tag-slot absolute" style={style} data-shared={shared || undefined}>
      {shared && <span className="station-tag-shared px-box px-outline" aria-hidden="true" />}
      <button
        type="button"
        aria-label={label}
        data-camera-target=""
        data-spot={spot}
        data-state={state}
        onClick={activate}
        className="station-tag px-box px-outline px-drop relative flex min-h-(--machine-station-tag-min-height) items-center py-1 pr-3 pl-12 text-left"
      >
        {exercise}
      </button>
      {/* The number badge sits on the tag but outside the button, so the button's visible
          text ("Benkpress") is part of its name ("Benkpress, øvelse 1 av 6, neste"). */}
      <span className="station-tag-badge" data-state={state} aria-hidden="true">
        {state === "done" ? <CheckIcon scale={2} /> : number}
      </span>
    </span>
  );
}
