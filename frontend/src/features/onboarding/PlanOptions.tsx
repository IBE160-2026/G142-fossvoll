"use client";

import { useEffect, useRef } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import type { SplitOption } from "@/rules/split-options";

interface PlanOptionsProps {
  /** Buddy's line above the cards. */
  line: string;
  options: SplitOption[];
  /** Velg on a card; a rejection keeps the cards so the next tap retries. */
  onChoose: (option: SplitOption) => Promise<void>;
}

/**
 * Step 6's Split option cards: name, Workouts per week and the Workout list, each with Velg.
 * Focus moves to the first card's Velg when the cards appear.
 */
export function PlanOptions({ line, options, onChoose }: PlanOptionsProps) {
  const busy = useRef(false);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector("button")?.focus();
  }, []);

  const choose = async (option: SplitOption) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await onChoose(option);
    } catch (cause: unknown) {
      // Nothing was written; the cards stay and the next tap retries.
      console.error("RepRoute: could not write the chosen plan", cause);
    } finally {
      busy.current = false;
    }
  };

  return (
    <div className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[line]} />
      <ul ref={listRef} aria-label={ui["onboarding.plan.options.legend"]} className="m-0 flex list-none flex-col gap-(--spacing-card-gap) p-0">
        {options.map((option) => (
          <li key={option.templateId}>
            <RpgBox as="section" aria-labelledby={`plan-${option.templateId}`} drop className="flex flex-col gap-2 px-4 py-4">
              <h2 id={`plan-${option.templateId}`} className="type-body font-bold">
                {option.name}
              </h2>
              <p className="type-caption">{format(ui["onboarding.plan.per-week"], { n: option.perWeek })}</p>
              <ul aria-label={ui["onboarding.plan.workouts"]} className="type-body m-0 list-disc pl-5">
                {option.workouts.map((w) => (
                  <li key={w.id}>{w.name}</li>
                ))}
              </ul>
              <ButtonPrimary
                aria-label={format(ui["onboarding.plan.choose.label"], { split: option.name })}
                onClick={() => void choose(option)}
              >
                {ui["onboarding.plan.choose"]}
              </ButtonPrimary>
            </RpgBox>
          </li>
        ))}
      </ul>
    </div>
  );
}
