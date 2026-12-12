"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { saveEmail } from "@/data/onboarding";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { TextField } from "@/features/kit/TextField";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { cleanEmail, validateEmail, type EmailProblem } from "@/rules/email";

const PENDING_LINE = buddyLine(content.buddyLines, "account-pending") ?? "";

const PROBLEM_TEXT: Record<EmailProblem, string> = {
  missing: ui["onboarding.account.missing"],
  invalid: ui["onboarding.account.invalid"],
};

/**
 * Step 1 Konto: the email, kept on this device as a pending account (never synced here, and
 * no password is asked for or stored). Validates on blur; NESTE is never disabled, and with
 * a missing or invalid email it focuses the field and shows the line.
 */
export function StepAccount({ initialEmail }: { initialEmail: string }) {
  const announce = useStatus();
  const input = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const [email, setEmail] = useState(initialEmail);
  const [showProblem, setShowProblem] = useState(false);

  const problem = validateEmail(email);
  const error = showProblem && problem ? PROBLEM_TEXT[problem] : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (problem) {
      setShowProblem(true);
      input.current?.focus();
      return;
    }
    if (saving.current) return;
    saving.current = true;
    try {
      await saveEmail(cleanEmail(email));
      announce(PENDING_LINE);
    } catch (cause: unknown) {
      // Nothing was stored; the step stays and the next tap retries.
      console.error("RepRoute: could not save the email", cause);
    } finally {
      saving.current = false;
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[ui["onboarding.account.intro"]]} />
      <fieldset className="flex flex-col gap-3 border-0 p-0">
        <legend className="type-body mb-2 font-bold">{ui["onboarding.account.legend"]}</legend>
        <TextField
          label={ui["onboarding.account.email"]}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onValueChange={setEmail}
          onBlur={() => {
            if (cleanEmail(email) !== "") setShowProblem(true);
          }}
          error={error}
          inputRef={input}
        />
      </fieldset>
      <RpgBox className="min-h-hit-min px-4 py-2">
        <p className="type-caption">{ui["onboarding.account.caption"]}</p>
      </RpgBox>
      <ButtonPrimary type="submit">{ui["onboarding.next"]}</ButtonPrimary>
    </form>
  );
}
