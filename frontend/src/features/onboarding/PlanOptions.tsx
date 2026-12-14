"use client";

import { useEffect, useRef } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { useAiOfflineNotice } from "@/features/ai/use-advice";
import { useStatus } from "@/features/kit/StatusRegion";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import type { SplitOption } from "@/rules/split-options";

interface PlanOptionsProps {
  /** Buddy's line above the cards. */
  line: string;
  options: SplitOption[];
  /** The options are the AI's arrangement (Story 6.5): the caption "Tilpasset av Buddy" shows. */
  adapted?: boolean;
  /** Velg on a card; a rejection keeps the cards so the next tap retries. */
  onChoose: (option: SplitOption) => Promise<void>;
}

/**
 * Step 6's Split option cards: name, Workouts per week and the Workout list, each with Velg.
 * Focus moves to the first card's Velg when the cards appear.
 */
export function PlanOptions({ line, options, adapted = false, onChoose }: PlanOptionsProps) {
  const announce = useStatus();
  const offlineNotice = useAiOfflineNotice(true);
  const busy = useRef(false);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector("button")?.focus();
  }, []);

  // Said once when the AI's arrangement replaces the rule-made options.
  useEffect(() => {
    if (adapted) announce(ui["ai.caption"]);
  }, [adapted, announce]);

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
      {adapted && <p className="type-caption">{ui["ai.caption"]}</p>}
      {offlineNotice && <p className="type-caption">{offlineNotice}</p>}
      <ul ref={listRef} aria-label={ui["onboarding.plan.options.legend"]} className="m-0 flex list-none flex-col gap-(--spacing-card-gap) p-0">
        {options.map((option) => (
          <li key={option.templateId}>
            <RpgBox as="section" aria-labelledby={`plan-${option.templateId}`} drop className="flex flex-col gap-2 px-4 py-4">
              <h2 id={`plan-${option.templateId}`} className="type-body font-bold">
                {option.name}
              </h2>
              <p className="type-caption">{format(ui["onboarding.plan.per-week"], { n: option.perWeek })}</p>
              {option.adaptations && option.adaptations.length > 0 && (
                <ul aria-label={ui["ai.adaptations"]} className="type-caption m-0 flex list-none flex-wrap gap-2 p-0">
                  {option.adaptations.map((id) => (
                    <li key={id} className="px-box px-outline px-2">
                      {content.adaptations.find((a) => a.id === id)?.label ?? id}
                    </li>
                  ))}
                </ul>
              )}
              {option.whyId && <p className="type-caption">{content.buddyLines.find((l) => l.id === option.whyId)?.text}</p>}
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
