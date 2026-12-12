"use client";

import { useEffect, useRef } from "react";
import ui from "@content/ui.nb.json";
import { Buddy } from "@/features/hjem/Buddy";
import { RpgBox } from "./RpgBox";
import { useStatus } from "./StatusRegion";

/** Buddy at 6× (whole-number scale), as on every Buddy screen. */
const THINKING_SCALE = 6;

/** The thoughts in the bubble, in the order they appear. */
const THOUGHTS = [
  ui["onboarding.plan.thinking.step.1"],
  ui["onboarding.plan.thinking.step.2"],
  ui["onboarding.plan.thinking.step.3"],
] as const;

/**
 * The Thinking indicator: Buddy with a 3-step thought bubble. It announces "Buddy tenker …"
 * once when it appears (the bubble itself is not live). The thoughts show one after another;
 * under reduced motion all three are there at once and nothing moves. The caller decides how
 * long it stays (at least 1.2 s).
 */
export function Thinking() {
  const announce = useStatus();
  const announced = useRef(false);

  useEffect(() => {
    if (announced.current) return;
    announced.current = true;
    announce(ui["onboarding.plan.thinking"]);
  }, [announce]);

  return (
    <div className="flex flex-col items-center gap-3" data-testid="thinking">
      <RpgBox className="w-full px-4 py-3">
        <p className="type-body font-bold">{ui["onboarding.plan.thinking"]}</p>
        <ol className="mt-2 flex flex-col gap-1 pl-5">
          {THOUGHTS.map((thought, i) => (
            <li key={i} className="thinking-step type-body list-decimal">
              {thought}
            </li>
          ))}
        </ol>
      </RpgBox>
      <Buddy label={ui["buddy.a11y.happy"]} scale={THINKING_SCALE} pose="idle" />
    </div>
  );
}
