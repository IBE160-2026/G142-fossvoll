"use client";

import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { useSessionEvents } from "@/data/session";
import { cx } from "@/features/kit/cx";
import { LevelBadge } from "@/features/kit/LevelBadge";
import { XpBar } from "@/features/kit/XpBar";
import { finishesOf, level } from "@/rules/level";

/**
 * The Hjem HUD in the header bar: the Level badge, "XP til nivå n" and the XP bar, which
 * is empty between Sessions. The Level is derived from the live finishes (1 + those with
 * ≥ 1 Set), never stored.
 */
export function Hud() {
  const events = useSessionEvents();
  const current = level(finishesOf(events ?? []));
  // Until the events have loaded the Level is unknown: keep the space, show no number.
  const loading = events === undefined;
  return (
    <div className="flex items-center gap-4">
      <LevelBadge level={current} label={ui["hud.level"]} className={loading ? "invisible" : undefined} />
      <div className="min-w-0 flex-1">
        <p className="mb-2 flex flex-wrap items-baseline gap-x-3">
          <span className="type-pixel-label uppercase">{ui["hud.xp"]}</span>
          <span className={cx("type-caption text-on-bar-muted", loading && "invisible")}>{format(ui["hud.next-level"], { level: current + 1 })}</span>
        </p>
        <XpBar
          label={ui["xp.bar.label"]}
          description={ui["xp.bar.description"]}
          value={0}
          max={100}
          valueText={format(ui["xp.bar.valuetext"], { xp: 0 })}
        />
      </div>
    </div>
  );
}
