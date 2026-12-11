"use client";

import { useEffect, useState } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";

/** How long a pop stays mounted, in ms: its 8-step rise (0.8 s) and a short hold. */
export const XP_POP_MS = 1200;

/**
 * "+15 XP" over Buddy after a logged Set: an `xp-light` box ("+15" in Verdana, "XP" in
 * `pixel-label`) that rises and fades in 8 hard steps, then goes away. Decorative: hidden
 * from assistive tech (the status message carries the XP) and never catches a tap. Under
 * reduced motion it shows static. Mount it (with a new key) for each pop.
 */
export function XpPop({ xp }: { xp: number }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShown(false), XP_POP_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <span className="xp-pop px-box px-outline absolute flex items-baseline gap-1 px-2 py-1" aria-hidden="true">
      <span className="xp-pop-number">{format(ui["xp.pop.amount"], { xp })}</span>
      <span className="xp-pop-label uppercase">{ui["hud.xp"]}</span>
    </span>
  );
}
