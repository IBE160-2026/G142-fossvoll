"use client";

import { useEffect, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { loadBuddyLook, saveBuddyLook } from "@/data/buddy-look";
import { RpgBox } from "@/features/kit/RpgBox";
import { useStatus } from "@/features/kit/StatusRegion";
import type { BuddyLookData } from "@/rules/buddy-look";
import { LookPicker } from "./LookPicker";
import { createPickSaver } from "./pick-saver";

/**
 * Buddy → Utseende: the Buddy creator picks with the saved look selected. Every tap shows
 * at once and saves `BuddyLook` (no draft, no save button). The picks wait for the saved
 * look, so the User never sees the defaults flash by.
 */
export function UtseendeView() {
  const announce = useStatus();
  const [look, setLook] = useState<BuddyLookData | null>(null);
  const saver = useRef<ReturnType<typeof createPickSaver<BuddyLookData>> | null>(null);

  useEffect(() => {
    let alive = true;
    loadBuddyLook()
      .then((initial) => {
        if (!alive) return;
        saver.current = createPickSaver({
          initial,
          save: saveBuddyLook,
          onChange: setLook,
          onFail: () => announce(ui["utseende.failed"]),
        });
        setLook(initial);
      })
      .catch((cause: unknown) => console.error("RepRoute: could not read Buddy's look", cause));
    return () => {
      alive = false;
    };
  }, [announce]);

  return (
    <>
      <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {ui["screen.utseende.title"]}
        </h1>
      </RpgBox>
      {look && <LookPicker look={look} onChange={(patch) => saver.current?.pick(patch)} />}
    </>
  );
}
