"use client";

import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import ui from "@content/ui.nb.json";
import { Hud } from "@/features/hjem/Hud";
import { HeaderBar } from "@/features/kit/HeaderBar";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useConnectivity } from "./ConnectivityProvider";
import { OfflineIndicator } from "./OfflineIndicator";

/**
 * Slim teal header for the tab views: "RepRoute" (on Hjem the HUD: Level and XP bar) and,
 * while offline, the Offline indicator. Pads for the top safe area.
 */
export function AppHeader() {
  const onHjem = usePathname() === "/";
  const { online, changes } = useConnectivity();
  // Open only for the offline period it was opened in; closes when back online.
  const [openIn, setOpenIn] = useState<number | null>(null);
  const explanationOpen = !online && openIn === changes;
  const explanationId = useId();

  return (
    <header className="sticky top-0 z-10">
      <HeaderBar
        className="pt-[calc(var(--spacing-2)+env(safe-area-inset-top))]"
        titleAs={onHjem ? "div" : "p"}
        title={onHjem ? <Hud /> : <span className="type-pixel-label">{ui["app.name"]}</span>}
        end={
          online ? null : (
            <OfflineIndicator
              expanded={explanationOpen}
              controls={explanationId}
              onToggle={() => setOpenIn(explanationOpen ? null : changes)}
            />
          )
        }
      />
      {explanationOpen && (
        <div className="px-gutter-mobile pb-2 tablet:px-gutter-wide">
          <SpeechBox id={explanationId} pages={[ui["offline.explanation"]]} />
        </div>
      )}
    </header>
  );
}
