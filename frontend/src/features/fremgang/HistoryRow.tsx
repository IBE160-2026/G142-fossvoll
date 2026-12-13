import Link from "next/link";
import ui from "@content/ui.nb.json";
import { dateName, format } from "@/content";
import { RightIcon } from "@/features/kit/icons";
import type { HistoryRow as Row } from "@/rules/history";

/**
 * One finished Session: Workout name, "Ons 25. nov · 52 min · 6 øvelser" and "+320 XP". A
 * zero-Set Session says "Ingen sett" in the same neutral ink, with no XP and no warning.
 */
export function HistoryRow({ row }: { row: Row }) {
  const zero = row.loggedSetCount < 1;
  const exercises = row.exerciseCount === 1 ? ui["fremgang.exercises-one"] : format(ui["fremgang.exercises"], { count: row.exerciseCount });
  const parts = [dateName(row.localStartDate, "short"), format(ui["fremgang.minutes"], { count: row.minutes })];
  parts.push(zero ? ui["fremgang.no-sets"] : exercises);
  return (
    <li>
      <Link href={`/fremgang/okt?id=${encodeURIComponent(row.id)}`} className="flex min-h-hit-min items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
        <div className="min-w-0">
          <p className="type-body">{row.name}</p>
          <p className="type-caption">{parts.join(" · ")}</p>
        </div>
        {!zero && <p className="type-body shrink-0">{format(ui["fremgang.xp"], { xp: row.xp })}</p>}
        <RightIcon scale={2} className="shrink-0" />
      </Link>
    </li>
  );
}
