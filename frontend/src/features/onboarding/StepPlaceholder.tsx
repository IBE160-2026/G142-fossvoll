"use client";

import { useRef } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { buddyLine } from "@/rules/buddy-line";

const PENDING_LINE = buddyLine(content.buddyLines, "account-pending") ?? "";

/**
 * Steps 2–6 until Stories 2.2–2.6 replace them one by one: a heading (the frame's), one
 * Buddy line and NESTE. Step 2 carries the account line from Step 1.
 */
export function StepPlaceholder({ step, onNext }: { step: number; onNext: () => Promise<void> }) {
  const busy = useRef(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    try {
      await onNext();
    } catch (cause: unknown) {
      // Nothing was stored; the step stays and the next tap retries.
      console.error("RepRoute: could not leave the onboarding step", cause);
    } finally {
      busy.current = false;
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[step === 2 ? PENDING_LINE : ui["onboarding.placeholder.line"]]} />
      <fieldset className="border-0 p-0">
        <legend className="type-body font-bold">{ui["onboarding.placeholder.legend"]}</legend>
      </fieldset>
      <ButtonPrimary type="submit">{ui["onboarding.next"]}</ButtonPrimary>
    </form>
  );
}
