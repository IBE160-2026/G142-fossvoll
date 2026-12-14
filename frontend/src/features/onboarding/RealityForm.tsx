"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { AlertIcon } from "@/features/kit/icons";
import { Segmented } from "@/features/kit/Segmented";
import { SpeechBox } from "@/features/kit/SpeechBox";
import type { BuddyLine } from "@/content";
import { useAdvisedRealityLine, useAiOfflineNotice } from "@/features/ai/use-advice";
import type { AiGoals } from "@/rules/ai-advice";
import { buddyLine } from "@/rules/buddy-line";
import {
  firstUnanswered,
  firstYes,
  REALITY_QUESTIONS,
  realityCheck,
  type RealityAnswers,
  type RealityQuestion,
} from "@/rules/reality-check";

const CONFLICT_LINE = buddyLine(content.buddyLines, "reality-conflict") ?? "";
const OK_LINE = buddyLine(content.buddyLines, "reality-ok") ?? "";

type UiKey = keyof typeof ui;
const text = (key: string) => ui[key as UiKey] as string;
type YesNo = "ja" | "nei";
const OPTIONS = [
  { id: "ja" as const, label: ui["onboarding.reality.yes"] },
  { id: "nei" as const, label: ui["onboarding.reality.no"] },
];
const toYesNo = (value: boolean | undefined): YesNo | undefined => (value === undefined ? undefined : value ? "ja" : "nei");

interface RealityFormProps {
  /** The answers to start from (a draft, or none). */
  initialAnswers: RealityAnswers;
  /** The latest Weekly Goal; `null` when there is none (then nothing conflicts). */
  weeklyGoal: number | null;
  /** The goals a request may carry; when set, the AI may pick Buddy's wording (Story 6.5). */
  aiGoals?: AiGoals;
  /** Called with the answers after every change (to keep a draft). */
  onChange?: (answers: RealityAnswers) => void;
  /** The User takes the suggested lower number. A rejection keeps the step so the next tap retries. */
  onAccept: (max: number) => Promise<void>;
  /** The User moves on without a change (no conflict, or keeps their own number). */
  onKeep: () => Promise<void>;
}

/** How many questions show: the answered ones plus the next, at most all four. */
function visibleCount(answers: RealityAnswers): number {
  const first = firstUnanswered(answers);
  return first === undefined ? REALITY_QUESTIONS.length : REALITY_QUESTIONS.indexOf(first) + 1;
}

/**
 * The Reality Check form (onboarding Step 5, reusable by "Endre mål"): Buddy asks four yes/no
 * questions one at a time, each a Speech box message plus a `fieldset` with a Ja/Nei Segmented;
 * answered ones stay editable. NESTE is never disabled: with an answer missing, focus goes to the
 * first unanswered question with a "!" line. With all four answered NESTE shows the result in
 * place: a warm line and NESTE, or (on a conflict) the suggested lower number with two choices.
 */
export function RealityForm({ initialAnswers, weeklyGoal, aiGoals, onChange, onAccept, onKeep }: RealityFormProps) {
  const saving = useRef(false);
  const lineId = useId();
  const groups = useRef<Partial<Record<RealityQuestion, HTMLFieldSetElement | null>>>({});
  const resultRef = useRef<HTMLDivElement>(null);
  const shown = useRef(visibleCount(initialAnswers));

  const [answers, setAnswers] = useState<RealityAnswers>(initialAnswers);
  const [flagged, setFlagged] = useState<RealityQuestion | undefined>();
  const [showResult, setShowResult] = useState(false);
  // The AI's line is fetched when the fourth answer is given and used only if it is there when
  // NESTE is pressed: the line is fixed for as long as the result shows, never swapped.
  const aiLine = useAdvisedRealityLine(answers, weeklyGoal, aiGoals);
  const [shownAiLine, setShownAiLine] = useState<BuddyLine | undefined>();
  const offlineNotice = useAiOfflineNotice(aiGoals !== undefined && showResult);

  const count = visibleCount(answers);
  const focusQuestion = (q: RealityQuestion) =>
    groups.current[q]?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();

  // A new question appeared: focus goes to its Segmented.
  useEffect(() => {
    if (count > shown.current) focusQuestion(REALITY_QUESTIONS[count - 1]);
    shown.current = count;
  }, [count]);

  // The result appeared: focus goes to it, so it is read.
  useEffect(() => {
    if (showResult) resultRef.current?.focus();
  }, [showResult]);

  const answer = (q: RealityQuestion, value: YesNo) => {
    const next = { ...answers, [q]: value === "ja" };
    setAnswers(next);
    setShowResult(false);
    setShownAiLine(undefined);
    onChange?.(next);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const missing = firstUnanswered(answers);
    if (missing) {
      setFlagged(missing);
      focusQuestion(missing);
      return;
    }
    setShownAiLine(aiLine);
    setShowResult(true);
  };

  const run = async (action: () => Promise<void>) => {
    if (saving.current) return;
    saving.current = true;
    try {
      await action();
    } catch (cause: unknown) {
      // Nothing was written; the step stays and the next tap retries.
      console.error("RepRoute: could not finish the reality check", cause);
    } finally {
      saving.current = false;
    }
  };

  const result = realityCheck(answers, weeklyGoal);
  const lead = firstYes(answers);
  const conflictText = shownAiLine
    ? format(shownAiLine.text, { max: result.max })
    : `${lead ? `${format(ui["onboarding.reality.lead"], { topic: text(`onboarding.reality.legend.${lead}`) })} ` : ""}${format(CONFLICT_LINE, { max: result.max })}`;
  const unanswered = firstUnanswered(answers);

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-(--spacing-card-gap)">
      {REALITY_QUESTIONS.slice(0, count).map((q) => {
        const missing = flagged === q && unanswered === q;
        return (
          <div key={q} className="flex flex-col gap-3">
            <SpeechBox pages={[text(`onboarding.reality.question.${q}`)]} />
            <fieldset
              ref={(el) => {
                groups.current[q] = el;
              }}
              aria-describedby={missing ? lineId : undefined}
              className="flex min-w-0 flex-col gap-2 border-0 p-0"
            >
              <legend className="type-body mb-2 font-bold">{text(`onboarding.reality.legend.${q}`)}</legend>
              <Segmented<YesNo>
                label={text(`onboarding.reality.question.${q}`)}
                labelHidden
                options={OPTIONS}
                value={toYesNo(answers[q])}
                onChange={(value) => answer(q, value)}
              />
              {missing && (
                <p id={lineId} className="text-field-error flex items-center gap-2">
                  <AlertIcon scale={2} className="text-field-error-icon shrink-0" />
                  {ui["onboarding.reality.missing"]}
                </p>
              )}
            </fieldset>
          </div>
        );
      })}

      {showResult && result.suggestion !== undefined ? (
        <div ref={resultRef} tabIndex={-1} className="flex flex-col gap-3 outline-none">
          <SpeechBox pages={[conflictText]} />
          {offlineNotice && <p className="type-caption">{offlineNotice}</p>}
          <ButtonPrimary type="button" onClick={() => void run(() => onAccept(result.suggestion!))}>
            {format(ui["onboarding.reality.accept"], { max: result.suggestion })}
          </ButtonPrimary>
          <ButtonSecondary type="button" onClick={() => void run(onKeep)}>
            {format(ui["onboarding.reality.keep"], { goal: weeklyGoal ?? "" })}
          </ButtonSecondary>
        </div>
      ) : showResult ? (
        <div ref={resultRef} tabIndex={-1} className="flex flex-col gap-3 outline-none">
          <SpeechBox pages={[shownAiLine?.text ?? OK_LINE]} />
          {offlineNotice && <p className="type-caption">{offlineNotice}</p>}
          <ButtonPrimary type="button" onClick={() => void run(onKeep)}>
            {ui["onboarding.next"]}
          </ButtonPrimary>
        </div>
      ) : (
        <ButtonPrimary type="submit">{ui["onboarding.next"]}</ButtonPrimary>
      )}
    </form>
  );
}
