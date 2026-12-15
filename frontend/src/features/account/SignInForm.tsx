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
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { cleanEmail, validateEmail, type EmailProblem } from "@/rules/email";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { LimitedLine } from "./LimitedLine";
import { signIn } from "./sign-in";

const OFFLINE_LINE = buddyLine(content.buddyLines, "signin-offline") ?? "";

const EMAIL_PROBLEM_TEXT: Record<EmailProblem, string> = {
  missing: ui["onboarding.account.missing"],
  invalid: ui["onboarding.account.invalid"],
};

interface SignInFormProps {
  initialEmail?: string;
  /** This phone holds that account's data: the email is shown, read-only, and only it can sign in. */
  lockedEmail?: string;
  /** Leaves the form (back to creating an account, or closing it). */
  onCancel?: () => void;
  cancelLabel?: string;
  /** Called after a sign-in; the parts that show the account re-render from the stored state. */
  onSignedIn?: () => void;
}

/**
 * Sign in with email and password (`current-password`, paste and password managers work). Wrong
 * credentials show "Feil e-post eller passord." under the password with focus there. With no
 * connection Buddy explains that signing in needs one; the app goes on working locally. Too many
 * attempts show a line under the form. "Glemt passord?" swaps the form for the one that mails a
 * reset link, with the email filled in.
 */
export function SignInForm({ initialEmail = "", lockedEmail, onCancel, cancelLabel, onSignedIn }: SignInFormProps) {
  const announce = useStatus();
  const { online } = useConnectivity();
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [email, setEmail] = useState(lockedEmail ?? initialEmail);
  const [otherAccount, setOtherAccount] = useState(false);
  const [password, setPassword] = useState("");
  const [showProblem, setShowProblem] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [offlineFailure, setOfflineFailure] = useState(false);
  const [limited, setLimited] = useState(false);
  const [forgot, setForgot] = useState(false);
  const forgotButton = useRef<HTMLButtonElement>(null);
  const returned = useRef(false);

  // Back from the reset form: focus returns to the button that opened it.
  useEffect(() => {
    if (forgot || !returned.current) return;
    returned.current = false;
    forgotButton.current?.focus();
  }, [forgot]);

  const emailProblem = validateEmail(email);
  const emailError = otherAccount
    ? ui["account.signin.other-account"]
    : showProblem && emailProblem
      ? EMAIL_PROBLEM_TEXT[emailProblem]
      : undefined;
  const passwordError = wrong
    ? ui["account.signin.wrong"]
    : showProblem && password === ""
      ? ui["onboarding.account.password.missing"]
      : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    if (emailProblem) {
      setShowProblem(true);
      emailInput.current?.focus();
      return;
    }
    if (password === "") {
      setShowProblem(true);
      passwordInput.current?.focus();
      return;
    }
    if (!online) {
      setOfflineFailure(true);
      return;
    }
    busy.current = true;
    setWrong(false);
    setOtherAccount(false);
    setOfflineFailure(false);
    setLimited(false);
    try {
      const result = await signIn(cleanEmail(email), password);
      if (result === "wrong") {
        setWrong(true);
        requestAnimationFrame(() => passwordInput.current?.focus());
      } else if (result === "offline") {
        setOfflineFailure(true);
      } else if (result === "limited") {
        setLimited(true);
      } else if (result === "other-account") {
        setOtherAccount(true);
        requestAnimationFrame(() => emailInput.current?.focus());
      } else {
        announce(ui["account.signin.done"]);
        onSignedIn?.();
      }
    } catch (cause: unknown) {
      console.error("RepRoute: sign-in failed", cause);
    } finally {
      busy.current = false;
    }
  };

  if (forgot) {
    return (
      <ForgotPasswordForm
        initialEmail={email}
        lockedEmail={lockedEmail}
        onCancel={() => {
          returned.current = true;
          setForgot(false);
        }}
      />
    );
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex w-full flex-col gap-3">
      {(!online || offlineFailure) && <SpeechBox pages={[OFFLINE_LINE]} />}
      <fieldset className="flex flex-col gap-3 border-0 p-0">
        <legend className="type-body mb-2 font-bold">{ui["account.signin.legend"]}</legend>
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
            setOtherAccount(false);
          }}
          onBlur={() => {
            if (cleanEmail(email) !== "") setShowProblem(true);
          }}
          error={emailError}
          inputRef={emailInput}
        />
        <TextField
          label={ui["onboarding.account.password"]}
          type="password"
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          value={password}
          onValueChange={(value) => {
            setPassword(value);
            setWrong(false);
          }}
          error={passwordError}
          inputRef={passwordInput}
        />
        <ButtonSecondary
          ref={forgotButton}
          type="button"
          className="self-start"
          // Keeps the focus where it is: a blur would add a line above and move the button away
          // from under the finger before the click lands.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setPassword("");
            setShowProblem(false);
            setWrong(false);
            setOfflineFailure(false);
            setLimited(false);
            setForgot(true);
          }}
        >
          {ui["account.forgot.open"]}
        </ButtonSecondary>
      </fieldset>
      <ButtonPrimary type="submit">{ui["account.signin.submit"]}</ButtonPrimary>
      {onCancel && (
        <ButtonSecondary type="button" onClick={onCancel}>
          {cancelLabel ?? ui["account.signin.cancel"]}
        </ButtonSecondary>
      )}
      {limited && <LimitedLine />}
    </form>
  );
}
