"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { completeOnboarding, goToStep, ONBOARDING_STEPS, useOnboarding } from "@/data/onboarding";
import { startOrResumeSession } from "@/data/session";
import { documentTitle } from "@/app/document-title";
import { HeaderBar } from "@/features/kit/HeaderBar";
import { StepAccount } from "./StepAccount";
import { StepBuddy } from "./StepBuddy";
import { StepEquipment } from "./StepEquipment";
import { StepGoals } from "./StepGoals";
import { aiGoalsOf } from "@/rules/ai-advice";
import { StepPlan } from "./StepPlan";
import { StepReality } from "./StepReality";
import { useDocumentTitle } from "./use-document-title";

const STEP_NAMES = [
  ui["onboarding.step.1"],
  ui["onboarding.step.2"],
  ui["onboarding.step.3"],
  ui["onboarding.step.4"],
  ui["onboarding.step.5"],
  ui["onboarding.step.6"],
] as const;

/**
 * Full-screen onboarding (no Tab bar): the header with "Steg n av 6" and a Back icon, and
 * the current step. The step is stored on this device, so a reload resumes where the User
 * stopped. On every step change the document title changes and focus moves to the `<h1>`.
 * Once onboarding is completed (or the local store is unreadable) it leaves for Hjem.
 */
export function OnboardingView() {
  const router = useRouter();
  const state = useOnboarding();
  const step = state?.step;
  const leaving = state === null || state?.completed === true;
  const shownStep = useRef<number | null>(null);
  // Where to go once completed: Hjem, or the Gym Room after START ØKT.
  const exitTo = useRef("/");

  useEffect(() => {
    if (leaving) router.replace(exitTo.current);
  }, [leaving, router]);

  useDocumentTitle(step === undefined ? undefined : documentTitle(STEP_NAMES[step - 1]));

  // Only when the User moves between steps, not on the first load of the page.
  useEffect(() => {
    if (step === undefined) return;
    if (shownStep.current !== null && shownStep.current !== step) {
      document.querySelector<HTMLElement>("h1")?.focus();
    }
    shownStep.current = step;
  }, [step]);

  if (state == null || state.completed) return null;

  // START ØKT: a Session on the first Workout, then completed; "Til Hjem": just completed. A
  // failure stores nothing more and the next tap retries (starting reopens the open Session).
  const finish = async (start: boolean) => {
    const first = state.plan?.workouts[0];
    if (start && !first) throw new Error("There is no Workout to start");
    if (start && first) await startOrResumeSession(first);
    exitTo.current = start ? "/rom" : "/";
    await completeOnboarding();
  };

  return (
    <div className="flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="sticky top-0 z-10">
        <HeaderBar
          className="pt-[calc(var(--spacing-2)+env(safe-area-inset-top))]"
          titleAs="h1"
          title={STEP_NAMES[state.step - 1]}
          sub={format(ui["onboarding.step-of"], {
            n: state.step,
            total: ONBOARDING_STEPS,
          })}
          // Once a Split is chosen, Velg is final here: Back would only return to an editor that
          // ignores any changed answers (Epic 3 edits the plan).
          onBack={state.step > 1 && !(state.step === 6 && state.plan) ? () => void goToStep(state.step - 1) : undefined}
        />
      </header>
      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-(--spacing-card-gap) px-gutter-mobile py-6 tablet:px-gutter-wide">
        {state.step === 1 ? (
          <StepAccount key={1} initialEmail={state.email} />
        ) : state.step === 2 ? (
          <StepBuddy key={2} initialLook={state.look} initialName={state.name} />
        ) : state.step === 3 ? (
          <StepGoals key={3} initialAnswers={state.goals} />
        ) : state.step === 4 ? (
          <StepEquipment key={4} initialIds={state.equipment} />
        ) : state.step === 5 ? (
          <StepReality
            key={5}
            initialAnswers={state.reality}
            weeklyGoal={state.weeklyGoal}
            aiGoals={aiGoalsOf(state.goals, state.weeklyGoal, state.equipment)}
          />
        ) : (
          <StepPlan key={6} state={state} onFinish={finish} />
        )}
      </main>
    </div>
  );
}
