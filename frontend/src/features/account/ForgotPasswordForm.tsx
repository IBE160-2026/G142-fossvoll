"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { TextField } from "@/features/kit/TextField";
import { buddyLine } from "@/rules/buddy-line";
import { cleanEmail, validateEmail } from "@/rules/email";
import { FocusedLine } from "./FocusedLine";
import { LimitedLine } from "./LimitedLine";
import { requestResetLink } from "./password-reset";

const OFFLINE_LINE = buddyLine(content.buddyLines, "signin-offline") ?? "";

interface ForgotPasswordFormProps {
  initialEmail?: string;
  /** This phone holds that account's data: the email is shown, read-only. */
  lockedEmail?: string;
  /** Back to signing in. */
  onCancel?: () => void;
}

/**
 * "Glemt passord?": asks for the email and says a link is on its way if the email has an account,
 * which the app is never told. With no connection Buddy explains that this needs one.
 */
export function ForgotPasswordForm({ initialEmail = "", lockedEmail, onCancel }: ForgotPasswordFormProps) {
  const { online } = useConnectivity();
  const emailInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [email, setEmail] = useState(lockedEmail ?? initialEmail);
  const [showProblem, setShowProblem] = useState(false);
  const [offlineFailure, setOfflineFailure] = useState(false);
  const [answer, setAnswer] = useState<"sent" | "limited" | null>(null);

  // It replaces the button that opened it, so focus moves to its field.
  useEffect(() => {
    emailInput.current?.focus();
  }, []);

  const problem = validateEmail(email);
  const error =
    showProblem && problem
      ? ui[problem === "missing" ? "onboarding.account.missing" : "onboarding.account.invalid"]
      : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    if (problem) {
      setShowProblem(true);
      emailInput.current?.focus();
      return;
    }
    if (!online) {
      setOfflineFailure(true);
      return;
    }
    busy.current = true;
    setOfflineFailure(false);
    setAnswer(null);
    try {
      const result = await requestResetLink(cleanEmail(email));
      if (result === "offline") setOfflineFailure(true);
      else setAnswer(result);
    } catch (cause: unknown) {
      console.error("RepRoute: could not ask for a reset link", cause);
    } finally {
      busy.current = false;
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex w-full flex-col gap-3">
      {(!online || offlineFailure) && <SpeechBox pages={[OFFLINE_LINE]} />}
      <fieldset className="flex flex-col gap-3 border-0 p-0">
        <legend className="type-body mb-2 font-bold">{ui["account.forgot.legend"]}</legend>
        <TextField
          label={ui["onboarding.account.email"]}
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          readOnly={lockedEmail !== undefined}
          onValueChange={(value) => {
            setEmail(value);
            setAnswer(null);
          }}
          onBlur={() => {
            if (cleanEmail(email) !== "") setShowProblem(true);
          }}
          error={error}
          inputRef={emailInput}
        />
      </fieldset>
      <ButtonPrimary type="submit">{ui["account.forgot.submit"]}</ButtonPrimary>
      {onCancel && (
        <ButtonSecondary type="button" onClick={onCancel}>
          {ui["account.forgot.back"]}
        </ButtonSecondary>
      )}
      {answer === "sent" && <FocusedLine>{ui["account.forgot.sent"]}</FocusedLine>}
      {answer === "limited" && <LimitedLine />}
    </form>
  );
}
