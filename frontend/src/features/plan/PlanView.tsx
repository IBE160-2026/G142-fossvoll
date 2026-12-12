"use client";

import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { usePlan } from "@/data/plan";
import { useSessionEvents } from "@/data/session";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { buddyLine } from "@/rules/buddy-line";
import { nextWorkout } from "@/rules/rotation";
import { toRotationHistory } from "@/rules/session";
import { workoutName } from "@/rules/workout-name";

const exerciseName = (id: string) => content.exercises.find((e) => e.id === id)?.name ?? id;

/** "Benk med stang" or "" for an Exercise or Equipment the content does not know. */
function equipmentName(exerciseId: string): string {
  const equipmentId = content.exercises.find((e) => e.id === exerciseId)?.equipmentId;
  return content.equipment.find((e) => e.id === equipmentId)?.name ?? "";
}

/** "Endre mål": rendered but disabled until Story 3.6 wires it. */
function ChangeGoalsButton() {
  return (
    <ButtonSecondary disabled className="self-start disabled:cursor-not-allowed">
      {ui["plan.change-goals"]}
    </ButtonSecondary>
  );
}

/**
 * Plan: the active Split, its Workouts with their Exercises, the rotation's "Neste" tag and
 * "Dine økter". Read-only, and never a way to start a Session.
 */
export function PlanView() {
  const plan = usePlan();
  const sessionEvents = useSessionEvents();

  const heading = (
    <h1 tabIndex={-1} className="type-sheet-title">
      {ui["screen.plan.title"]}
    </h1>
  );

  // One wrapper in every state, so the heading keeps focus when the plan loads.
  const frame = (children: ReactNode) => (
    <div className="flex flex-col gap-(--spacing-card-gap)">
      {heading}
      {children}
    </div>
  );

  // Loading: the heading only.
  if (plan === undefined) return frame(null);

  if (plan === null || plan.workouts.length === 0) {
    return frame(
      <>
        <SpeechBox pages={[buddyLine(content.buddyLines, "plan-empty") ?? ""]} />
        <ChangeGoalsButton />
      </>,
    );
  }

  const next = sessionEvents ? nextWorkout(plan.workouts, toRotationHistory(sessionEvents)) : undefined;
  const splitName = content.splits.find((s) => s.id === plan.split.templateId)?.name ?? "";

  return frame(
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-body min-w-0 font-bold break-words">{splitName}</p>
        <ChangeGoalsButton />
      </div>
      <ul aria-label={ui["plan.workouts"]} className="m-0 flex list-none flex-col gap-(--spacing-card-gap) p-0">
        {plan.workouts.map((workout) => (
          <li key={workout.id}>
            <RpgBox as="section" aria-labelledby={`plan-workout-${workout.id}`} className="flex flex-col gap-2 px-4 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={`plan-workout-${workout.id}`} className="type-body font-bold">
                  {workoutName(workout, content) ?? ""}
                </h2>
                {next?.id === workout.id && (
                  <span className="px-box px-outline type-pixel-label px-2 pb-1 uppercase">
                    <span aria-hidden="true">{ui["plan.next"]}</span>
                    <span className="sr-only">{ui["plan.next.sr"]}</span>
                  </span>
                )}
              </div>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {workout.exercises.map((e) => {
                  const equipment = equipmentName(e.exerciseId);
                  return (
                    <li key={e.exerciseId} className="type-body min-w-0 break-words">
                      {exerciseName(e.exerciseId)}
                      <span className="type-caption block">
                        {equipment ? `${equipment} · ` : ""}
                        {format(ui["plan.sets"], { n: e.plannedSets })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </RpgBox>
          </li>
        ))}
      </ul>
      <section aria-labelledby="plan-own-heading" className="flex flex-col gap-2">
        <h2 id="plan-own-heading" className="type-body font-bold">
          {ui["plan.own.heading"]}
        </h2>
        <p className="type-body">{ui["plan.own.empty"]}</p>
      </section>
    </>,
  );
}
