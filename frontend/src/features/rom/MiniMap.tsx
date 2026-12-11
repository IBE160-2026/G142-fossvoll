"use client";

import type { ProgressState } from "@/rules/stations";
import { CheckIcon, MoreIcon } from "@/features/kit/icons";
import { cx } from "@/features/kit/cx";

/** One Mini-map square: an Exercise in Workout order, its state and whether its station is in view. */
export interface MiniMapSquare {
  /** 1-based Workout number. */
  number: number;
  state: ProgressState;
  inView: boolean;
}

interface MiniMapProps {
  squares: readonly MiniMapSquare[];
  /** A square tapped: Buddy walks to that Exercise's station (by its Workout number). */
  onSelect: (number: number) => void;
  className?: string;
}

/**
 * The Mini-map row under the room header: one 18 px square per Exercise in Workout order,
 * each in a 44 × 44 target with its Workout number under it (the number on its station's
 * tag). Done is mint with ✓, next `notice-light` with ▼, later plain; a cream bracket surrounds each run of squares whose station is in view. It wraps
 * to a second line when it runs out of width.
 *
 * A pointer shortcut only: `aria-hidden` with nothing focusable, since the station tags are
 * the keyboard and screen-reader path.
 */
export function MiniMap({ squares, onSelect, className }: MiniMapProps) {
  return (
    <div className={cx("mini-map flex flex-wrap", className)} aria-hidden="true">
      {squares.map((square, i) => (
        <span
          key={square.number}
          className="mini-map-cell"
          data-number={square.number}
          data-state={square.state}
          data-in-view={square.inView || undefined}
          data-run-start={(square.inView && !squares[i - 1]?.inView) || undefined}
          data-run-end={(square.inView && !squares[i + 1]?.inView) || undefined}
          onClick={() => onSelect(square.number)}
        >
          <span className="mini-map-square">
            {square.state === "done" && <CheckIcon scale={2} />}
            {square.state === "next" && <MoreIcon scale={2} />}
          </span>
          <span className="mini-map-number">{square.number}</span>
        </span>
      ))}
    </div>
  );
}
