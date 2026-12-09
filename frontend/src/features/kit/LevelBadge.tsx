import { cx } from "./cx";

interface LevelBadgeProps {
  level: number;
  /** "Nivå". */
  label: string;
  className?: string;
}

/** Light mustard square with a dark bevel: the label over the Level number. Reads "Nivå 1". */
export function LevelBadge({ level, label, className }: LevelBadgeProps) {
  return (
    <p
      className={cx(
        "level-badge px-box px-outline m-1 flex min-h-level-badge-height min-w-level-badge-width shrink-0 flex-col items-center justify-center px-2",
        className,
      )}
    >
      <span className="type-label-caps uppercase">{label}</span>{" "}
      <span className="type-level">{level}</span>
    </p>
  );
}
