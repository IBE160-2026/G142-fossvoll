"use client";

import { finishRealityStep, saveRealityDraft } from "@/data/onboarding";
import type { AiGoals } from "@/rules/ai-advice";
import type { RealityAnswers } from "@/rules/reality-check";
import { RealityForm } from "./RealityForm";

/**
 * Step 5 Hverdagen din: the Reality Check form with its answers kept as a draft on this device
 * (resume after a reload or Back). Accepting the suggestion writes a lower `GoalChange`;
 * keeping the goal writes nothing. Both move to Step 6.
 */
export function StepReality({
  initialAnswers,
  weeklyGoal,
  aiGoals,
}: {
  initialAnswers: RealityAnswers;
  weeklyGoal: number | null;
  aiGoals?: AiGoals;
}) {
  return (
    <RealityForm
      initialAnswers={initialAnswers}
      weeklyGoal={weeklyGoal}
      aiGoals={aiGoals}
      onChange={(answers) =>
        saveRealityDraft(answers).catch((cause: unknown) => console.error("RepRoute: could not keep the reality draft", cause))
      }
      onAccept={(max) => finishRealityStep(max)}
      onKeep={() => finishRealityStep()}
    />
  );
}
