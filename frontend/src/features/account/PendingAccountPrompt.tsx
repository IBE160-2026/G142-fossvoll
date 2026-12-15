"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { TextField } from "@/features/kit/TextField";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { cleanEmail, validateEmail } from "@/rules/email";
import { validatePassword } from "@/rules/password";
import { createAccount } from "./create-account";
import { LimitedLine } from "./LimitedLine";
import { PASSWORD_PROBLEM_TEXT } from "./password-text";
import { SignInForm } from "./SignInForm";

const ASK_LINE = buddyLine(content.buddyLines, "account-ask") ?? "";

/**
 * The controls under Buddy's question on Hjem: the password for an account that was pending
 * from offline onboarding. The email is not shown until the server says it is in use; then it
 * can be changed here, and nothing local is lost. The password is never stored.
 */
export function PendingAccountPrompt({ pendingEmail }: { pendingEmail: string }) {
  const announce = useStatus();
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const [email, setEmail] = useState(pendingEmail);
  const [password, setPassword] = useState("");
  const [showProblem, setShowProblem] = useState(false);
  const [taken, setTaken] = useState(false);
  const [editEmail, setEditEmail] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [limited, setLimited] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Buddy's question is a new Buddy message: announced once when it shows.
  useEffect(() => {
    announce(ASK_LINE);
  }, [announce]);

  const passwordProblem = validatePassword(password);
  const emailProblem = validateEmail(email);
  const passwordError =
    showProblem && passwordProblem
      ? PASSWORD_PROBLEM_TEXT[passwordProblem]
      : unavailable
        ? ui["account.ask.unavailable"]
        : undefined;
  const emailError = taken
    ? ui["onboarding.account.taken"]
    : showProblem && emailProblem
      ? ui[emailProblem === "missing" ? "onboarding.account.missing" : "onboarding.account.invalid"]
      : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving.current) return;
    if (editEmail && emailProblem) {
      setShowProblem(true);
      emailInput.current?.focus();
      return;
    }
    if (passwordProblem) {
      setShowProblem(true);
      passwordInput.current?.focus();
      return;
    }
    saving.current = true;
    setUnavailable(false);
    setLimited(false);
    try {
      const result = await createAccount(cleanEmail(email), password);
      if (result === "created") {
        announce(ui["onboarding.account.created"]);
      } else if (result === "taken" || result === "invalid") {
        setTaken(result === "taken");
        setEditEmail(true);
        setShowProblem(result === "invalid");
        requestAnimationFrame(() => emailInput.current?.focus());
      } else if (result === "limited") {
        setLimited(true);
      } else {
        // Nothing changes; the next tap or the next visit tries again.
        setUnavailable(true);
      }
    } catch (cause: unknown) {
      console.error("RepRoute: could not save the account", cause);
    } finally {
      saving.current = false;
    }
  };

  const useAnotherEmail = () => {
    setTaken(false);
    setEmail("");
    setShowProblem(false);
    emailInput.current?.focus();
  };

  if (signingIn) {
    return <SignInForm initialEmail={email} onCancel={() => setSigningIn(false)} />;
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex w-full flex-col gap-3">
      {editEmail && (
        <>
          <TextField
            label={ui["onboarding.account.email"]}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onValueChange={(value) => {
              setEmail(value);
              setTaken(false);
            }}
            error={emailError}
            inputRef={emailInput}
          />
          {taken && (
            <>
              <ButtonSecondary type="button" onClick={() => setSigningIn(true)}>
                {ui["account.signin.taken"]}
              </ButtonSecondary>
              <ButtonSecondary type="button" onClick={useAnotherEmail}>
                {ui["onboarding.account.other-email"]}
              </ButtonSecondary>
            </>
          )}
        </>
      )}
      <TextField
        label={ui["onboarding.account.password"]}
        type="password"
        autoComplete="new-password"
        autoCapitalize="none"
        spellCheck={false}
        value={password}
        onValueChange={setPassword}
        onBlur={() => {
          if (password !== "") setShowProblem(true);
        }}
        error={passwordError}
        inputRef={passwordInput}
      />
      <ButtonPrimary type="submit">{ui["account.ask.submit"]}</ButtonPrimary>
      {limited && <LimitedLine />}
    </form>
  );
}
