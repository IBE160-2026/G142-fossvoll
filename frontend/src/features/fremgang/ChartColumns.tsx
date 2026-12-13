"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

interface ChartColumnsProps {
  /** The axis label under each Week ("Uke 46" without the word: "46"). */
  labels: readonly string[];
  /** Each Week's button name: what a screen reader hears on focus. */
  names: readonly string[];
  /** Each Week's value tooltip. */
  tips: readonly string[];
  /** The marks drawn inside Week `i` (positioned in the plot area). */
  plot: (index: number) => ReactNode;
}

/**
 * The chart body: one focusable button per Week (≥ 44 px wide; the chart scrolls inside its own
 * box on a narrow screen, never the page). The value tooltip opens on focus, tap or hover and
 * stays until Esc or a tap elsewhere; it never hides on its own, not even on blur or mouse-leave.
 */
export function ChartColumns({ labels, names, tips, plot }: ChartColumnsProps) {
  const [open, setOpen] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const tipId = useId();
  const count = labels.length;

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const edge = (i: number) => (i === 0 ? "start" : i === count - 1 ? "end" : undefined);
  return (
    <div ref={root} className="chart-scroll">
      <div className="chart-grid" style={{ gridTemplateColumns: `repeat(${count}, minmax(44px, 1fr))`, minWidth: count * 44 }}>
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            className="chart-col"
            aria-label={names[i]}
            aria-describedby={open === i ? tipId : undefined}
            onFocus={() => setOpen(i)}
            onClick={() => setOpen(i)}
            onMouseEnter={() => setOpen(i)}
          >
            <span className="chart-plot" aria-hidden="true">
              {plot(i)}
            </span>
            {open === i && (
              <span id={tipId} role="tooltip" className="chart-tip" data-edge={edge(i)}>
                {tips[i]}
              </span>
            )}
          </button>
        ))}
        {labels.map((label) => (
          <span key={`w${label}`} className="chart-week type-caption" aria-hidden="true">
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
