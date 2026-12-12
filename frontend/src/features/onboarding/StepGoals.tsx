"use client";

import { saveGoalsDraft, saveGoalsStep } from "@/data/onboarding";
import type { GoalAnswers } from "@/rules/goals";
import { GoalsForm } from "./GoalsForm";

/**
 * Step 3 Dine mål: the goals form with its answers kept as a draft on this device (resume
 * after a reload or Back). NESTE appends the first `GoalChange` and moves to Step 4.
 */
export function StepGoals({ initialAnswers }: { initialAnswers: GoalAnswers }) {
  return (
    <GoalsForm
      initialAnswers={initialAnswers}
      onChange={(answers) =>
        saveGoalsDraft(answers).catch((cause: unknown) => console.error("RepRoute: could not keep the goals draft", cause))
      }
      onSubmit={saveGoalsStep}
    />
  );
}
