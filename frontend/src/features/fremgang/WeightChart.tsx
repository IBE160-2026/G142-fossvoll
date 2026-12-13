"use client";

import { useState } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { PickerSheet } from "@/features/kit/PickerSheet";
import { changeText, kgText, weekNumber, weightSummary, type WeightPoint } from "@/rules/progress";
import { ChartCard } from "./ChartCard";
import { ChartColumns } from "./ChartColumns";
import { ChartTable } from "./ChartTable";

const SWITCH_ID = "chart-switch-exercise";
const weeks = (n: number) => (n === 1 ? ui["chart.weeks-one"] : format(ui["chart.weeks"], { n }));

/** An Exercise's picker label: "Benkpress", or "Benkpress (Stang)" when it has a variant. */
export function exerciseLabel(id: string): string {
  const e = content.exercises.find((x) => x.id === id);
  if (!e) return id;
  return e.variant ? `${e.name} (${e.variant})` : e.name;
}

interface WeightChartProps {
  exerciseId: string;
  points: readonly WeightPoint[];
  onPick: (exerciseId: string) => void;
}

/**
 * The weight chart: a stepped line (one step per Week, the heaviest Set) with square markers,
 * the first and last values labeled, an always-visible summary and a table view. "Bytt øvelse"
 * picks the Exercise. An Exercise never logged shows an empty frame.
 */
export function WeightChart({ exerciseId, points, onPick }: WeightChartProps) {
  const [picking, setPicking] = useState(false);
  const name = exerciseLabel(exerciseId);
  const summary = weightSummary(points);
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pct = (v: number) => (max === min ? 50 : 8 + (84 * (v - min)) / (max - min));
  const marked = points.map((p, i) => (p.kg !== undefined ? i : -1)).filter((i) => i >= 0);
  const firstMarked = marked[0];
  const lastMarked = marked[marked.length - 1];
  // One data point is a single square marker with no line (carried flat Weeks would only imply more).
  const drawLine = marked.length > 1;

  let summaryText: string | undefined;
  if (summary) {
    if (summary.kind === "single") summaryText = format(ui["chart.weight.single"], { kg: kgText(summary.kg) });
    else if (summary.deltaKg === 0) summaryText = format(ui["chart.weight.same"], { weeks: weeks(summary.weeks) });
    else
      summaryText = format(ui[summary.deltaKg > 0 ? "chart.weight.up" : "chart.weight.down"], {
        kg: kgText(Math.abs(summary.deltaKg)),
        weeks: weeks(summary.weeks),
      });
  }
  const colName = (p: WeightPoint) =>
    p.kg === undefined
      ? format(ui["chart.weight.col-none"], { n: weekNumber(p.week) })
      : format(ui["chart.weight.col"], { n: weekNumber(p.week), kg: kgText(p.kg) });

  const rows = exerciseOptions();
  return (
    <>
      <ChartCard
        title={ui["fremgang.frame.weight"]}
        action={
          <ButtonSecondary id={SWITCH_ID} aria-haspopup="dialog" onClick={() => setPicking(true)}>
            {ui["chart.switch-exercise"]}
          </ButtonSecondary>
        }
        empty={points.length === 0 ? format(ui["chart.weight.none"], { exercise: name }) : undefined}
        summary={summaryText ? `${name}: ${summaryText}` : undefined}
        chart={
          <ChartColumns
            labels={points.map((p) => String(weekNumber(p.week)))}
            names={points.map(colName)}
            tips={points.map(colName)}
            plot={(i) => {
              const p = points[i]!;
              const y = pct(p.value);
              const prev = i > 0 ? pct(points[i - 1]!.value) : undefined;
              const edge = i === 0 ? "start" : i === points.length - 1 ? "end" : undefined;
              return (
                <>
                  {drawLine && <span className="chart-step" style={{ bottom: `${y}%` }} />}
                  {drawLine && prev !== undefined && prev !== y && (
                    <span className="chart-rise" style={{ bottom: `${Math.min(y, prev)}%`, height: `${Math.abs(y - prev)}%` }} />
                  )}
                  {p.kg !== undefined && <span className="chart-marker" style={{ bottom: `${y}%` }} />}
                  {p.kg !== undefined && (i === firstMarked || i === lastMarked) && (
                    <span className="chart-value" data-edge={edge} style={{ bottom: `calc(${y}% + 12px)` }}>
                      {kgText(p.kg)}
                    </span>
                  )}
                </>
              );
            }}
          />
        }
        table={
          <ChartTable
            caption={`${ui["fremgang.frame.weight"]}: ${name}`}
            headers={[ui["chart.table.week"], ui["chart.table.heaviest"], ui["chart.table.change"]]}
            rows={points.map((p) => [
              weekNumber(p.week),
              p.kg === undefined ? "–" : `${kgText(p.kg)} kg`,
              p.change === undefined ? "–" : `${changeText(p.change)} kg`,
            ])}
          />
        }
      />
      <PickerSheet
        open={picking}
        title={ui["chart.exercise.title"]}
        groups={[{ heading: ui["chart.exercise.group"], rows }]}
        currentId={exerciseId}
        returnFocusId={SWITCH_ID}
        onPick={(id) => {
          onPick(id);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </>
  );
}

function exerciseOptions() {
  return content.exercises.map((e) => ({ id: e.id, name: exerciseLabel(e.id) }));
}
