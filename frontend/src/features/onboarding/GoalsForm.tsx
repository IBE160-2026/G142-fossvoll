"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent, ReactNode, RefObject } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { Chip } from "@/features/kit/Chip";
import { AlertIcon } from "@/features/kit/icons";
import { Segmented } from "@/features/kit/Segmented";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { Stepper } from "@/features/kit/Stepper";
import { WeekStrip } from "@/features/kit/WeekStrip";
import { buddyLine } from "@/rules/buddy-line";
import {
  EXPERIENCES,
  firstMissing,
  FOCUSES,
  OBJECTIVES,
  toggleFocus,
  validWeeklyGoal,
  WEEKLY_GOAL_MAX,
  WEEKLY_GOAL_MIN,
  type Experience,
  type Focus,
  type GoalAnswers,
  type GoalGroup,
  type Objective,
} from "@/rules/goals";
import { parseDecimal } from "@/rules/logging";

const INTRO_LINE = buddyLine(content.buddyLines, "goals-intro") ?? "";

type UiKey = keyof typeof ui;
const text = (key: string) => ui[key as UiKey] as string;

interface GroupProps {
  legend: string;
  /** The "!" line under the group, when it is flagged. */
  missing?: string;
  fieldsetRef?: RefObject<HTMLFieldSetElement | null>;
  children: ReactNode;
}

function Group({ legend, missing, fieldsetRef, children }: GroupProps) {
  const lineId = useId();
  return (
    <fieldset
      ref={fieldsetRef}
      aria-describedby={missing ? lineId : undefined}
      className="flex min-w-0 flex-col gap-2 border-0 p-0"
    >
      <legend className="type-body mb-2 font-bold">{legend}</legend>
      {children}
      {missing && (
        <p id={lineId} className="text-field-error flex items-center gap-2">
          <AlertIcon scale={2} className="text-field-error-icon shrink-0" />
          {missing}
        </p>
      )}
    </fieldset>
  );
}

interface GoalsFormProps {
  /** The answers to start from (a draft, the latest `GoalChange`, or none). */
  initialAnswers: GoalAnswers;
  /** Called with complete answers on NESTE; a rejection keeps the form so the next tap retries. */
  onSubmit: (answers: GoalAnswers) => Promise<void>;
  /** Called with the answers after every change (to keep a draft). */
  onChange?: (answers: GoalAnswers) => void;
}

/**
 * The goals form (onboarding Step 3, reused by "Endre mål"): Erfaring and Mål (Segmented),
 * Fokus (Chips), Økter i uka (Stepper plus a 7-day strip). NESTE is never disabled: with an
 * answer missing, focus moves to the first unanswered group and a "!" line says what is
 * missing; the line goes once the group is answered. Nothing is submitted until all four are set.
 */
export function GoalsForm({ initialAnswers, onSubmit, onChange }: GoalsFormProps) {
  const saving = useRef(false);
  const experienceRef = useRef<HTMLFieldSetElement>(null);
  const objectiveRef = useRef<HTMLFieldSetElement>(null);
  const focusRef = useRef<HTMLFieldSetElement>(null);
  const weeklyRef = useRef<HTMLInputElement>(null);

  const [answers, setAnswers] = useState<GoalAnswers>(initialAnswers);
  // The Stepper's text: empty until touched; unreadable text counts as unanswered.
  const [weeklyText, setWeeklyText] = useState(initialAnswers.weeklyGoal?.toString() ?? "");
  const [flagged, setFlagged] = useState<GoalGroup | undefined>();

  const update = (next: GoalAnswers) => {
    setAnswers(next);
    onChange?.(next);
  };

  const changeWeekly = (value: string) => {
    setWeeklyText(value);
    const parsed = parseDecimal(value);
    update({ ...answers, weeklyGoal: validWeeklyGoal(parsed) ? parsed : undefined });
  };

  /** The line shows for the flagged group while it is still unanswered. */
  const lineFor = (group: GoalGroup) =>
    flagged === group && firstMissing(onlyGroup(answers, group)) === group
      ? text(`onboarding.goals.missing.${group}`)
      : undefined;

  const focusGroup = (group: GoalGroup) => {
    if (group === "weeklyGoal") weeklyRef.current?.focus();
    else if (group === "focus") focusRef.current?.querySelector<HTMLElement>("button")?.focus();
    else {
      const ref = group === "experience" ? experienceRef : objectiveRef;
      ref.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving.current) return;
    const missing = firstMissing(answers);
    if (missing) {
      setFlagged(missing);
      focusGroup(missing);
      return;
    }
    saving.current = true;
    try {
      await onSubmit(answers);
    } catch (cause: unknown) {
      // Nothing was written; the step stays and the next tap retries.
      console.error("RepRoute: could not save the goals", cause);
    } finally {
      saving.current = false;
    }
  };

  const weeklyMissing = lineFor("weeklyGoal");

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[INTRO_LINE]} />

      <Group legend={ui["onboarding.goals.experience.legend"]} missing={lineFor("experience")} fieldsetRef={experienceRef}>
        <Segmented<Experience>
          label={ui["onboarding.goals.experience.legend"]}
          labelHidden
          options={EXPERIENCES.map((id) => ({ id, label: text(`onboarding.goals.experience.${id}`) }))}
          value={answers.experience}
          onChange={(experience) => update({ ...answers, experience })}
        />
      </Group>

      <Group legend={ui["onboarding.goals.objective.legend"]} missing={lineFor("objective")} fieldsetRef={objectiveRef}>
        <Segmented<Objective>
          label={ui["onboarding.goals.objective.legend"]}
          labelHidden
          options={OBJECTIVES.map((id) => ({ id, label: text(`onboarding.goals.objective.${id}`) }))}
          value={answers.objective}
          onChange={(objective) => update({ ...answers, objective })}
        />
      </Group>

      <Group legend={ui["onboarding.goals.focus.legend"]} missing={lineFor("focus")} fieldsetRef={focusRef}>
        <div className="flex flex-wrap gap-2">
          {FOCUSES.map((id: Focus) => (
            <Chip
              key={id}
              label={text(`onboarding.goals.focus.${id}`)}
              pressed={answers.focus.includes(id)}
              onToggle={() => update({ ...answers, focus: toggleFocus(answers.focus, id) })}
            />
          ))}
        </div>
      </Group>

      <fieldset className="flex min-w-0 flex-col gap-3 border-0 p-0">
        <legend className="type-body mb-2 font-bold">{ui["onboarding.goals.weekly.legend"]}</legend>
        <Stepper
          label={ui["onboarding.goals.weekly.label"]}
          unit={ui["onboarding.goals.weekly.unit"]}
          value={weeklyText}
          onValueChange={changeWeekly}
          step={1}
          min={WEEKLY_GOAL_MIN}
          max={WEEKLY_GOAL_MAX}
          startAtMin
          valueText={(value) => format(ui["onboarding.goals.weekly.valuetext"], { value })}
          decreaseLabel={ui["onboarding.goals.weekly.decrease"]}
          increaseLabel={ui["onboarding.goals.weekly.increase"]}
          invalid={weeklyMissing !== undefined}
          invalidText={weeklyMissing ?? ""}
          inputRef={weeklyRef}
        />
        <WeekStrip count={answers.weeklyGoal ?? 0} />
      </fieldset>

      <div className="flex flex-col gap-3">
        <ButtonPrimary type="submit">{ui["onboarding.next"]}</ButtonPrimary>
        <p className="type-caption text-center">{ui["onboarding.goals.later"]}</p>
      </div>
    </form>
  );
}

/** The answers reduced to one group, so `firstMissing` tells whether that group is answered. */
function onlyGroup(answers: GoalAnswers, group: GoalGroup): GoalAnswers {
  const full: GoalAnswers = {
    experience: "helt-ny",
    objective: "bli-sterkere",
    focus: ["bein"],
    weeklyGoal: WEEKLY_GOAL_MIN,
  };
  return { ...full, [group]: answers[group] };
}
