import type { CSSProperties, MouseEvent } from "react";

interface StationTagProps {
  /** The 1-based Workout number of the Exercise it shows. */
  number: number;
  /** The Exercise it shows (the station's first unlogged one). */
  exercise: string;
  /** Full accessible name, e.g. "Benkpress, øvelse 1 av 6, neste". */
  label: string;
  /** The NESTE station: its badge uses the next colour. */
  next: boolean;
  /** Shared by several Exercises: a second tag edge shows 6 px behind it. */
  shared: boolean;
  style?: CSSProperties;
}

/**
 * A MachineStation tag: a cream, focusable button (≥ 44 px) with the number badge and the
 * Exercise. In Story 1.5 activating it only focuses it (the room pans to it); Story 1.6
 * makes Buddy walk there.
 */
export function StationTag({ number, exercise, label, next, shared, style }: StationTagProps) {
  // Safari does not focus a button on click; focusing it pans the camera.
  const focus = (event: MouseEvent<HTMLButtonElement>) => event.currentTarget.focus();
  return (
    <span className="station-tag-slot absolute" style={style} data-shared={shared || undefined}>
      {shared && <span className="station-tag-shared px-box px-outline" aria-hidden="true" />}
      <button
        type="button"
        aria-label={label}
        data-camera-target=""
        onClick={focus}
        className="station-tag px-box px-outline px-drop relative flex min-h-(--machine-station-tag-min-height) items-center py-1 pr-3 pl-12 text-left"
      >
        {exercise}
      </button>
      {/* The number badge sits on the tag but outside the button, so the button's visible
          text ("Benkpress") is part of its name ("Benkpress, øvelse 1 av 6, neste"). */}
      <span className="station-tag-badge" data-next={next || undefined} aria-hidden="true">
        {number}
      </span>
    </span>
  );
}
