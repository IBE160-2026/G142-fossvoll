import ui from "@content/ui.nb.json";
import { format } from "@/content";
import type { SetRecord } from "@/data/db";
import { effortCaption } from "@/features/logging/effort-label";
import { RightIcon } from "@/features/kit/icons";
import { formatDecimal } from "@/rules/logging";

interface SetRowProps {
  n: number;
  set: SetRecord;
  edited: boolean;
  onOpen: () => void;
}

/** One logged Set in Økt-detalj: "Sett 2", "60 kg · 8 reps", an "endret" tag and ▶. A button (≥ 44 px) named by its visible text that opens its Choice dialog. */
export function SetRow({ n, set, edited, onOpen }: SetRowProps) {
  const kg = formatDecimal(set.weightKg);
  const reps = formatDecimal(set.reps);
  const effort = effortCaption(set.effort);
  return (
    <li>
      <button
        type="button"
        data-set-id={set.id}
        onClick={onOpen}
        className="flex min-h-hit-min w-full flex-wrap items-center gap-x-3 px-4 py-2 text-left"
      >
        <span className="type-body font-bold">{format(ui["okt.set"], { n })}</span>
        <span className="type-body">{format(ui["okt.set-values"], { kg, reps })}</span>
        {effort && <span className="type-caption">{effort}</span>}
        {edited && <span className="type-caption">{ui["okt.set-edited"]}</span>}
        <RightIcon scale={2} className="ml-auto shrink-0" />
      </button>
    </li>
  );
}
