import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { cx } from "./cx";
import { CheckIcon } from "./icons";

const DAYS = 7;
/** Day initials, Monday first (bokmål: M T O T F L S), from `content/`. */
const DAY_INITIALS = [
  ui["week-strip.day.1"],
  ui["week-strip.day.2"],
  ui["week-strip.day.3"],
  ui["week-strip.day.4"],
  ui["week-strip.day.5"],
  ui["week-strip.day.6"],
  ui["week-strip.day.7"],
] as const;

interface WeekStripProps {
  /** Days to fill, 0–7; the first N pips are mint with ✓. Anything else counts as 0. */
  count: number;
  className?: string;
}

/**
 * Seven day pips (the Weekly Goal at a glance). Not interactive: the first N are mint with ✓
 * (never colour alone); the whole strip is one image with a text alternative ("3 av 7 dager").
 */
export function WeekStrip({ count, className }: WeekStripProps) {
  const filled = Number.isInteger(count) ? Math.min(DAYS, Math.max(0, count)) : 0;
  return (
    <div
      role="img"
      aria-label={format(ui["week-strip.alt"], { n: filled, total: DAYS })}
      className={cx("week-strip flex justify-between gap-1", className)}
    >
      {DAY_INITIALS.map((initial, i) => (
        <span key={i} aria-hidden="true" className="week-pip px-box px-outline" data-filled={i < filled ? "true" : undefined}>
          <span className="week-pip-mark">{i < filled && <CheckIcon scale={2} />}</span>
          <span className="week-pip-day type-caption">{initial}</span>
        </span>
      ))}
    </div>
  );
}
