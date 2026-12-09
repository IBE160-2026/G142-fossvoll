import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { LevelBadge } from "@/features/kit/LevelBadge";
import { XpBar } from "@/features/kit/XpBar";
import { level } from "@/rules/level";

/**
 * The Hjem HUD in the header bar: the Level badge, "XP til nivå n" and the XP bar, which
 * is empty between Sessions. The Level comes from the finishes (none until Story 1.10).
 */
export function Hud() {
  const current = level([]);
  return (
    <div className="flex items-center gap-4">
      <LevelBadge level={current} label={ui["hud.level"]} />
      <div className="min-w-0 flex-1">
        <p className="mb-2 flex flex-wrap items-baseline gap-x-3">
          <span className="type-pixel-label uppercase">{ui["hud.xp"]}</span>
          <span className="type-caption text-on-bar-muted">{format(ui["hud.next-level"], { level: current + 1 })}</span>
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
