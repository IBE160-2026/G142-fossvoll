"use client";

import { useEffect, useMemo, useState } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { chooseSplit, type OnboardingState } from "@/data/onboarding";
import { Thinking } from "@/features/kit/Thinking";
import { useStatus } from "@/features/kit/StatusRegion";
import { useAdvisedOptions } from "@/features/ai/use-advice";
import { aiGoalsOf } from "@/rules/ai-advice";
import { buddyLine } from "@/rules/buddy-line";
import { splitOptions, type SplitOption } from "@/rules/split-options";
import { PlanEditor } from "./PlanEditor";
import { PlanOptions } from "./PlanOptions";

/** Buddy thinks at least this long before the cards show. */
export const THINKING_MIN_MS = 1200;

interface StepPlanProps {
  state: OnboardingState;
  /** START ØKT (true) or "Til Hjem" (false): the caller completes onboarding and leaves. */
  onFinish: (start: boolean) => Promise<void>;
}

/**
 * Step 6 Velg plan: Buddy thinks (at least 1.2 s), then 2–3 rule-made Split option cards. Velg
 * writes the Split; the chosen plan is then edited (add or remove Exercises) and START ØKT or
 * "Til Hjem" ends onboarding. A reload after Velg resumes on the edit view.
 */
export function StepPlan({ state, onFinish }: StepPlanProps) {
  const announce = useStatus();
  const name = state.name;
  const [chosenHere, setChosenHere] = useState(false);
  const [thought, setThought] = useState(state.plan !== null);

  useEffect(() => {
    if (thought) return;
    const timer = setTimeout(() => setThought(true), THINKING_MIN_MS);
    return () => clearTimeout(timer);
  }, [thought]);

  const options = useMemo(
    () =>
      splitOptions(
        { focus: state.goals.focus, weeklyGoal: state.weeklyGoal ?? state.goals.weeklyGoal, equipment: state.equipment },
        content,
      ),
    [state.goals.focus, state.goals.weeklyGoal, state.weeklyGoal, state.equipment],
  );

  // The AI's arrangement replaces the rule-made options if a valid one arrives before a choice.
  const advised = useAdvisedOptions(
    options,
    aiGoalsOf(state.goals, state.weeklyGoal ?? state.goals.weeklyGoal, state.equipment),
    state.reality,
  );

  const choose = async (option: SplitOption) => {
    // Set before the write: the live plan can arrive before this resumes.
    setChosenHere(true);
    try {
      await chooseSplit({
        templateId: option.templateId,
        workouts: option.workouts.map((w) => ({ templateId: w.id, exercises: w.exercises })),
      });
    } catch (cause: unknown) {
      setChosenHere(false);
      throw cause;
    }
    announce(format(ui["onboarding.plan.chosen"], { split: option.name }));
  };

  if (state.plan) {
    return (
      <PlanEditor
        plan={state.plan}
        equipment={state.equipment}
        line={buddyLine(content.buddyLines, "plan-chosen", name) ?? ""}
        focusOnMount={chosenHere}
        onFinish={onFinish}
      />
    );
  }
  if (!thought) return <Thinking />;
  return <PlanOptions
      line={buddyLine(content.buddyLines, "plan-pick", name) ?? ""}
      options={advised.options}
      adapted={advised.adapted}
      onChoose={choose}
    />;
}
