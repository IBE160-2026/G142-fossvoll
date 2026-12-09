import { useId } from "react";
import { cx } from "./cx";

interface XpBarProps {
  /** Accessible name, e.g. "XP for denne økta". */
  label: string;
  /** Read after the name: what the bar means. */
  description: string;
  value: number;
  max: number;
  /** Spoken value, e.g. "0 XP". */
  valueText: string;
  className?: string;
}

const TICKS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Teal track with a mustard fill and a tick every tenth. A `progressbar`; empty between
 * Sessions. Framed in mint on bars, in ink elsewhere.
 */
export function XpBar({ label, description, value, max, valueText, className }: XpBarProps) {
  const descriptionId = useId();
  // Story 1.9 can log past the planned total: the bar and its value stop at max.
  const clamped = Math.min(max, Math.max(0, value));
  const percent = max > 0 ? (clamped / max) * 100 : 0;
  return (
    <>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
        aria-describedby={descriptionId}
        className={cx("xp-bar px-box px-outline relative mx-1 h-xp-bar-height overflow-hidden", className)}
      >
        <div className="xp-bar-fill h-full" style={{ width: `${percent}%` }} />
        <div aria-hidden="true">
          {TICKS.map((tick) => (
            <span
              key={tick}
              className="xp-bar-tick absolute inset-y-0 w-(--px)"
              style={{ left: `calc(${tick * 10}% - var(--px))` }}
            />
          ))}
        </div>
      </div>
      <p id={descriptionId} className="sr-only">
        {description}
      </p>
    </>
  );
}
