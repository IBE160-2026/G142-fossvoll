"use client";

import { useId, useState } from "react";
import ui from "@content/ui.nb.json";
import { HeaderBar } from "@/features/kit/HeaderBar";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useConnectivity } from "./ConnectivityProvider";
import { OfflineIndicator } from "./OfflineIndicator";

/**
 * Slim teal header for the tab views: "RepRoute" and, while offline, the Offline
 * indicator. Pads for the top safe area. Story 1.4 replaces it on Hjem with the HUD.
 */
export function AppHeader() {
  const { online, changes } = useConnectivity();
  // Open only for the offline period it was opened in; closes when back online.
  const [openIn, setOpenIn] = useState<number | null>(null);
  const explanationOpen = !online && openIn === changes;
  const explanationId = useId();

  return (
    <header className="sticky top-0 z-10">
      <HeaderBar
        className="pt-[calc(var(--spacing-2)+env(safe-area-inset-top))]"
        title={<span className="type-pixel-label">{ui["app.name"]}</span>}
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
