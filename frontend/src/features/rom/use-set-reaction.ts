"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/features/app/feedback";
import { reactionSteps, type ReactionPhase } from "@/rules/set-reaction";

/**
 * Buddy's reaction to a logged Set: each new `trigger.key` (set after the Set is committed)
 * plays lift → cheer → sip, restarting at once on the next Set. Returns the current phase, or
 * `null` when he is idle. A walk or the finish (`interrupted`) ends it for good: he never
 * resumes a sip after walking. Visual only: it holds no write, no tap and no focus. Every state
 * change comes from a timer (the first one a tick after the commit), never from the effect body.
 */
export function useSetReaction(trigger: { key: number } | undefined, interrupted: boolean): ReactionPhase | null {
  const [phase, setPhase] = useState<ReactionPhase | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // The newest key that has played or been dropped: a mount, or the end of a walk, plays nothing.
  const handled = useRef(trigger?.key);

  useEffect(() => {
    const later = (ms: number, next: ReactionPhase | null) => timers.current.push(setTimeout(() => setPhase(next), ms));
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
    if (interrupted || !trigger) {
      handled.current = trigger?.key;
      later(0, null);
      return;
    }
    if (trigger.key === handled.current) return;
    handled.current = trigger.key;
    let at = 0;
    for (const { phase: next, ms } of reactionSteps(reducedMotion())) {
      later(at, next);
      at += ms;
    }
    later(at, null);
  }, [trigger, interrupted]);

  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );

  return phase;
}
