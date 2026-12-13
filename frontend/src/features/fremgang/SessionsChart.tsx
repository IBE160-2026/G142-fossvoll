"use client";

import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { weekNumber, type SessionsPoint, type SessionsSummary } from "@/rules/progress";
import { ChartCard } from "./ChartCard";
import { ChartColumns } from "./ChartColumns";
import { ChartTable } from "./ChartTable";

const sessions = (n: number) => (n === 1 ? ui["chart.sessions.count-one"] : format(ui["chart.sessions.count"], { n }));
const weeks = (n: number) => (n === 1 ? ui["chart.weeks-one"] : format(ui["chart.weeks"], { n }));

/**
 * Sessions per Week: outlined bars, a dashed goal line, ★ on goal Weeks, the current Week hatched
 * (still going, never a miss). A rest Week is just an empty bar. Summary and table view included.
 */
export function SessionsChart({ points, summary }: { points: readonly SessionsPoint[]; summary: SessionsSummary }) {
  const top = Math.max(1, ...points.map((p) => Math.max(p.count, p.goal ?? 0)));
  const pct = (n: number) => (84 * n) / top;
  const colName = (p: SessionsPoint) => {
    const n = weekNumber(p.week);
    const base =
      p.goal === undefined
        ? format(ui["chart.sessions.col-nogoal"], { n, count: p.count })
        : format(ui["chart.sessions.col"], { n, count: p.count, goal: p.goal });
    return `${base}${p.met ? ui["chart.sessions.met"] : ""}${p.current ? ui["chart.sessions.current"] : ""}`;
  };
  const summaryText = [
    format(ui["chart.sessions.summary"], { sessions: sessions(summary.sessions), weeks: weeks(summary.weeks) }),
    summary.streak > 0 ? format(ui["chart.sessions.streak"], { weeks: weeks(summary.streak) }) : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <ChartCard
      title={ui["fremgang.frame.sessions"]}
      summary={summaryText}
      legend={ui["chart.sessions.legend"]}
      chart={
        <ChartColumns
          labels={points.map((p) => String(weekNumber(p.week)))}
          names={points.map(colName)}
          tips={points.map(colName)}
          plot={(i) => {
            const p = points[i]!;
            return (
              <>
                {p.goal !== undefined && <span className="chart-goal" style={{ bottom: `${pct(p.goal)}%` }} />}
                {p.count > 0 && <span className="chart-bar" data-current={p.current || undefined} style={{ height: `${pct(p.count)}%` }} />}
                <span className="chart-value" style={{ bottom: `calc(${pct(p.count)}% + 6px)` }}>
                  {p.count}
                  {p.met ? "★" : ""}
                </span>
              </>
            );
          }}
        />
      }
      table={
        <ChartTable
          caption={ui["fremgang.frame.sessions"]}
          headers={[ui["chart.table.week"], ui["chart.table.sessions"], ui["chart.table.goal-met"]]}
          rows={points.map((p) => [weekNumber(p.week), p.count, p.met ? ui["chart.table.yes"] : ""])}
        />
      }
    />
  );
}
