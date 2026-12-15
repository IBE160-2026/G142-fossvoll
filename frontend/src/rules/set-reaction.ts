// Buddy's reaction to a logged Set (Story 7.6, UX-DR30): he lifts, then cheers with a heart,
// then sips from his mint bottle while the User rests. Pure: no React, no timers. The room
// plays the steps (`features/rom/use-set-reaction.ts`) after the Set is committed, so the
// reaction only ever follows the write and never holds it up (NFR-1, SM-9).

/** The lift: 2 frames, 0.6 s each. */
export const LIFT_MS = 1200;
/** The cheer with its heart: 2 frames, 0.35 s each. */
export const CHEER_MS = 700;
/**
 * The sip during rest: 2 frames, 0.8 s each, for this long. Rest has no end of its own (the
 * count-up just runs), so the sip is a short beat and then he is idle again, never a loop that
 * runs for minutes.
 */
export const SIP_MS = 12_000;

export type ReactionPhase = "lift" | "cheer" | "sip";

export interface ReactionStep {
  phase: ReactionPhase;
  ms: number;
}

/**
 * The steps after a logged Set, in order. Under reduced motion the whole reaction is one static
 * cheer frame (with the heart) held for the lift and the cheer, with no lift and no sip.
 */
export function reactionSteps(reduced: boolean): readonly ReactionStep[] {
  if (reduced) return [{ phase: "cheer", ms: LIFT_MS + CHEER_MS }];
  return [
    { phase: "lift", ms: LIFT_MS },
    { phase: "cheer", ms: CHEER_MS },
    { phase: "sip", ms: SIP_MS },
  ];
}

/** The phase `elapsed` ms after the Set was logged, or `null` once the reaction is over. */
export function reactionPhaseAt(elapsed: number, reduced: boolean): ReactionPhase | null {
  let start = 0;
  for (const { phase, ms } of reactionSteps(reduced)) {
    if (elapsed < start + ms) return elapsed >= start ? phase : null;
    start += ms;
  }
  return null;
}

/** The Buddy pose that draws a phase: the cheer here is the short 0.7 s one, not the finish's. */
export const REACTION_POSE = { lift: "lift", cheer: "set-cheer", sip: "sip" } as const;
