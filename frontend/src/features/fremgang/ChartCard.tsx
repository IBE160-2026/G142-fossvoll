"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { RpgBox } from "@/features/kit/RpgBox";

interface ChartCardProps {
  title: string;
  /** A control beside the title ("Bytt øvelse"). */
  action?: ReactNode;
  /** The always-visible text summary. */
  summary?: string;
  /** Shown instead of the chart, the summary and the toggle (an Exercise never logged). */
  empty?: string;
  chart: ReactNode;
  table: ReactNode;
  /** A line under the chart explaining its marks. */
  legend?: string;
}

/**
 * A chart frame: title, the chart or its table ("Vis som tabell" swaps them and keeps focus on
 * the toggle), the text summary that always shows, and an optional legend.
 */
export function ChartCard({ title, action, summary, empty, chart, table, legend }: ChartCardProps) {
  const [asTable, setAsTable] = useState(false);
  return (
    <RpgBox as="section" aria-label={title} className="flex flex-col gap-2 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="type-label-caps uppercase">{title}</h2>
        {action}
      </div>
      {empty !== undefined ? (
        <p className="type-body">{empty}</p>
      ) : (
        <>
          {asTable ? table : chart}
          {summary && <p className="type-body">{summary}</p>}
          {!asTable && legend && <p className="type-caption">{legend}</p>}
          <button
            type="button"
            onClick={() => setAsTable((v) => !v)}
            className="text-link type-body inline-flex min-h-(--text-link-min-height) items-center self-start px-1"
          >
            {asTable ? ui["chart.show-chart"] : ui["chart.show-table"]}
          </button>
        </>
      )}
    </RpgBox>
  );
}
