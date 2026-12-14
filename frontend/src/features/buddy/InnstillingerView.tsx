"use client";

import ui from "@content/ui.nb.json";
import { updateUserSettings, useEffortScale } from "@/data/user-settings";
import { RpgBox } from "@/features/kit/RpgBox";
import { KontoSection } from "./KontoSection";
import { Segmented, type SegmentedOption } from "@/features/kit/Segmented";
import { useStatus } from "@/features/kit/StatusRegion";
import { format } from "@/content";
import { EFFORT_SCALES, type EffortScale } from "@/rules/effort-scale";

const OPTIONS: readonly SegmentedOption<EffortScale>[] = EFFORT_SCALES.map((id) => ({
  id,
  label: ui[`innstillinger.effort.${id}`],
}));

/** Innstillinger: for now one setting, the Innsats-skala. A pick applies at once (no save button). */
export function InnstillingerView() {
  const announce = useStatus();
  const scale = useEffortScale();

  const pick = async (next: EffortScale) => {
    try {
      await updateUserSettings({ effortScale: next });
      announce(format(ui["innstillinger.effort.saved"], { scale: ui[`innstillinger.effort.${next}`] }));
    } catch (cause: unknown) {
      console.error("RepRoute: could not save the Effort scale", cause);
      announce(ui["innstillinger.effort.failed"]);
    }
  };

  return (
    <>
      <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {ui["screen.innstillinger.title"]}
        </h1>
      </RpgBox>
      <RpgBox as="section" className="flex flex-col gap-3 px-4 py-3">
        {scale && (
          <Segmented label={ui["innstillinger.effort.label"]} options={OPTIONS} value={scale} onChange={(next) => void pick(next)} />
        )}
        <ul className="flex flex-col gap-1">
          {EFFORT_SCALES.map((id) => (
            <li key={id}>{ui[`innstillinger.effort.${id}.help`]}</li>
          ))}
        </ul>
        <p className="type-caption">{ui["innstillinger.effort.note"]}</p>
      </RpgBox>
      <KontoSection />
    </>
  );
}
