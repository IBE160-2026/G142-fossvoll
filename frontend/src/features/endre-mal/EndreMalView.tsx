"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { getDeviceSetting } from "@/data/device-settings";
import { loadLatestGoal, saveEquipmentChange, saveGoalsChange, saveWeeklyGoalChange } from "@/data/goals";
import { changeSplit } from "@/data/plan";
import { documentTitle } from "@/app/document-title";
import { HeaderBar } from "@/features/kit/HeaderBar";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { useStatus } from "@/features/kit/StatusRegion";
import { Thinking } from "@/features/kit/Thinking";
import { EquipmentForm } from "@/features/onboarding/EquipmentForm";
import { GoalsForm } from "@/features/onboarding/GoalsForm";
import { OnboardingGate } from "@/features/onboarding/OnboardingGate";
import { useAdvisedOptions } from "@/features/ai/use-advice";
import { PlanOptions } from "@/features/onboarding/PlanOptions";
import { aiGoalsOf } from "@/rules/ai-advice";
import { RealityForm } from "@/features/onboarding/RealityForm";
import { THINKING_MIN_MS } from "@/features/onboarding/StepPlan";
import { useDocumentTitle } from "@/features/onboarding/use-document-title";
import { buddyLine } from "@/rules/buddy-line";
import { answersOf, EMPTY_ANSWERS, normalizeEquipment, type GoalAnswers, type GoalData } from "@/rules/goals";
import { normalizeReality, type RealityAnswers } from "@/rules/reality-check";
import { splitOptions, type SplitOption } from "@/rules/split-options";

/** Endre mål runs onboarding's steps 3–6 as steps 1–4. */
const STEPS = 4;
const STEP_NAMES = [ui["onboarding.step.3"], ui["onboarding.step.4"], ui["onboarding.step.5"], ui["onboarding.step.6"]] as const;
const KNOWN_EQUIPMENT = content.equipment.map((e) => e.id);

/** What the flow starts from: the latest goal and the saved Hverdagen din answers. */
interface Start {
  goal: GoalData | null;
  reality: RealityAnswers;
}

/**
 * "Endre mål": a full-screen flow (no Tab bar) that reuses the goals, Equipment, Hverdagen din
 * and Split-option screens as "Steg 1 av 4" … "4 av 4", every answer prefilled from the current
 * goals. The step lives in memory only: leaving at any point writes nothing more, and goals
 * already saved stay. Only Velg changes the active Split; the old one and all history stay.
 */
export function EndreMalView() {
  return (
    <OnboardingGate>
      <Flow />
    </OnboardingGate>
  );
}

function Flow() {
  const router = useRouter();
  const announce = useStatus();
  const [start, setStart] = useState<Start | null | undefined>(undefined);
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState<GoalData | null>(null);
  const [goals, setGoals] = useState<GoalAnswers>(EMPTY_ANSWERS);
  const [equipment, setEquipment] = useState<string[]>([]);
  const [reality, setReality] = useState<RealityAnswers>({});
  const [thought, setThought] = useState(false);
  const shownStep = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [latest, draft] = await Promise.all([loadLatestGoal(), getDeviceSetting("realityDraft")]);
        if (cancelled) return;
        setGoal(latest);
        setGoals(latest ? answersOf(latest) : EMPTY_ANSWERS);
        setEquipment(normalizeEquipment(latest?.equipment, KNOWN_EQUIPMENT));
        setReality(normalizeReality(draft));
        setStart({ goal: latest, reality: normalizeReality(draft) });
      } catch (cause: unknown) {
        console.error("RepRoute: could not read the goals", cause);
        if (!cancelled) setStart(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const leave = () => router.push("/plan");

  // An unreadable store or no goal at all: nothing to change, back to Plan.
  const unavailable = start === null || (start !== undefined && start.goal === null);
  useEffect(() => {
    if (unavailable) router.replace("/plan");
  }, [unavailable, router]);

  useDocumentTitle(start ? documentTitle(`${ui["endre.title"]}: ${STEP_NAMES[step - 1]}`) : undefined);

  // Only when the User moves between steps, not on the first load of the page.
  useEffect(() => {
    if (!start) return;
    if (shownStep.current !== null && shownStep.current !== step) document.querySelector<HTMLElement>("h1")?.focus();
    shownStep.current = step;
  }, [step, start]);

  useEffect(() => {
    if (step !== 4 || thought) return;
    const timer = setTimeout(() => setThought(true), THINKING_MIN_MS);
    return () => clearTimeout(timer);
  }, [step, thought]);

  const options = useMemo(
    () =>
      step === 4 && goal
        ? splitOptions({ focus: goal.focus, weeklyGoal: goal.weeklyGoal, equipment }, content)
        : [],
    [step, goal, equipment],
  );

  const advised = useAdvisedOptions(
    options,
    aiGoalsOf(goals, goal?.weeklyGoal ?? goals.weeklyGoal, equipment),
    reality,
  );

  const refreshGoal = async () => setGoal(await loadLatestGoal());

  const submitGoals = async (answers: GoalAnswers) => {
    await saveGoalsChange(answers);
    await refreshGoal();
    setGoals(answers);
    setStep(2);
  };

  const submitEquipment = async (ids: string[]) => {
    await saveEquipmentChange(ids);
    await refreshGoal();
    setEquipment(normalizeEquipment(ids, KNOWN_EQUIPMENT));
    setStep(3);
  };

  const finishReality = async (acceptedMax?: number) => {
    if (acceptedMax !== undefined) {
      await saveWeeklyGoalChange(acceptedMax);
      await refreshGoal();
    }
    setThought(false);
    setStep(4);
  };

  const choose = async (option: SplitOption) => {
    await changeSplit({
      templateId: option.templateId,
      workouts: option.workouts.map((w) => ({ templateId: w.id, exercises: w.exercises })),
    });
    announce(format(ui["onboarding.plan.chosen"], { split: option.name }));
    router.push("/plan");
  };

  if (!start || unavailable) return null;

  return (
    <div className="flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="sticky top-0 z-10">
        <HeaderBar
          className="pt-[calc(var(--spacing-2)+env(safe-area-inset-top))]"
          titleAs="h1"
          title={STEP_NAMES[step - 1]}
          sub={format(ui["endre.step-of"], { n: step, total: STEPS })}
          onBack={step === 1 ? leave : () => setStep(step - 1)}
        />
      </header>
      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-(--spacing-card-gap) px-gutter-mobile py-6 tablet:px-gutter-wide">
        {step === 1 ? (
          <GoalsForm key={1} initialAnswers={goals} onChange={setGoals} onSubmit={submitGoals} />
        ) : step === 2 ? (
          <EquipmentForm
            key={2}
            initialIds={equipment}
            onChange={setEquipment}
            onSubmit={submitEquipment}
            onSkip={() => submitEquipment([])}
          />
        ) : step === 3 ? (
          <RealityForm
            key={3}
            initialAnswers={reality}
            weeklyGoal={goal?.weeklyGoal ?? null}
            aiGoals={aiGoalsOf(goals, goal?.weeklyGoal ?? goals.weeklyGoal, equipment)}
            onChange={setReality}
            onAccept={(max) => finishReality(max)}
            onKeep={() => finishReality()}
          />
        ) : !thought ? (
          <Thinking />
        ) : (
          <>
            <PlanOptions
              line={buddyLine(content.buddyLines, "plan-pick") ?? ""}
              options={advised.options}
              adapted={advised.adapted}
              onChoose={choose}
            />
            <ButtonSecondary onClick={leave}>{ui["endre.keep-plan"]}</ButtonSecondary>
          </>
        )}
      </main>
    </div>
  );
}
