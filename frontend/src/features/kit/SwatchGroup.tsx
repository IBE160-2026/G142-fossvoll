import type { ReactNode } from "react";

interface SwatchGroupProps {
  /** The group's name, e.g. "Hud"; the Swatches inside repeat it in their own names. */
  legend: string;
  children: ReactNode;
}

/** A `fieldset` with a visible `legend` around a group of Swatches. */
export function SwatchGroup({ legend, children }: SwatchGroupProps) {
  return (
    <fieldset className="flex flex-col gap-2 border-0 p-0">
      <legend className="type-body mb-2 font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
