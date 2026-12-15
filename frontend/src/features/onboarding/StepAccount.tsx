"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { useAccount } from "@/data/account";
import { goToStep, saveEmail } from "@/data/onboarding";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { createAccount } from "@/features/account/create-account";
import { LimitedLine } from "@/features/account/LimitedLine";
import { PASSWORD_PROBLEM_TEXT } from "@/features/account/password-text";
import { SignInForm } from "@/features/account/SignInForm";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { RpgBox } from "@/features/kit/RpgBox";
import { emailDraft, setEmailDraft } from "@/features/privacy/email-draft";
import { PrivacyLink } from "@/features/privacy/PrivacyLink";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { TextField } from "@/features/kit/TextField";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { cleanEmail, validateEmail, type EmailProblem } from "@/rules/email";
import { validatePassword } from "@/rules/password";

const PENDING_LINE = buddyLine(content.buddyLines, "account-pending") ?? "";

const PROBLEM_TEXT: Record<EmailProblem, string> = {
  missing: ui["onboarding.account.missing"],
  invalid: ui["onboarding.account.invalid"],
};

/**
 * Step 1 Konto. Online: email and password, and the account is made at once (the token is kept
 * on this device, the password never is). Offline, or when the server cannot be reached: the
 * email alone, kept as a pending account that Buddy turns into an account later. Validates on
 * blur; NESTE is never disabled, and with a missing or invalid field it focuses it and shows the
 * line. An email already in use keeps everything and offers "Bruk en annen e-post". Too many
 * attempts show a line once; if the next NESTE is refused too, the account is kept pending, so
 * a new User is never stuck here.
 */
export function StepAccount({ initialEmail }: { initialEmail: string }) {
  const announce = useStatus();
  const { online } = useConnectivity();
  const account = useAccount();
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const refused = useRef(false);
  const [email, setEmail] = useState(initialEmail || emailDraft());
  const [password, setPassword] = useState("");
  const [showProblem, setShowProblem] = useState(false);
  const [showPasswordProblem, setShowPasswordProblem] = useState(false);
  const [taken, setTaken] = useState(false);
  const [limited, setLimited] = useState(false);
  const [mode, setMode] = useState<"register" | "signin">("register");

  // An account made on this device already: Step 1 only shows it (Back from Step 2).
  const made = account.state === "account" ? account.email : undefined;
  const asksPassword = online && made === undefined;

  const problem = validateEmail(email);
  const passwordProblem = validatePassword(password);
  const emailError = taken
    ? ui["onboarding.account.taken"]
    : showProblem && problem
      ? PROBLEM_TEXT[problem]
      : undefined;
  const passwordError = showPasswordProblem && passwordProblem ? PASSWORD_PROBLEM_TEXT[passwordProblem] : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving.current) return;
    if (made !== undefined) {
      await goToStep(2);
      return;
    }
    if (problem) {
      setShowProblem(true);
      emailInput.current?.focus();
      return;
    }
    if (asksPassword && passwordProblem) {
      setShowPasswordProblem(true);
      passwordInput.current?.focus();
      return;
    }
    saving.current = true;
    setLimited(false);
    try {
      const address = cleanEmail(email);
      const result = asksPassword ? await createAccount(address, password, 2) : "unavailable";
      if (result === "created") {
        setEmailDraft("");
        announce(ui["onboarding.account.created"]);
      } else if (result === "taken") {
        setTaken(true);
        emailInput.current?.focus();
      } else if (result === "invalid") {
        setShowProblem(true);
        emailInput.current?.focus();
      } else if (result === "limited" && !refused.current) {
        refused.current = true;
        setLimited(true);
      } else {
        // Offline, the server could not be reached, or it refused twice: a pending account.
        await saveEmail(address);
        setEmailDraft("");
        announce(PENDING_LINE);
      }
    } catch (cause: unknown) {
      // Nothing was stored; the step stays and the next tap retries.
      console.error("RepRoute: could not save the account", cause);
    } finally {
      saving.current = false;
    }
  };

  const useAnotherEmail = () => {
    setTaken(false);
    setEmail("");
    setEmailDraft("");
    setShowProblem(false);
    emailInput.current?.focus();
  };

  if (mode === "signin") {
    return (
      <div className="flex flex-col gap-(--spacing-card-gap)">
        <SignInForm
          initialEmail={email}
          onCancel={() => setMode("register")}
          cancelLabel={ui["account.signin.back"]}
          onSignedIn={() => setMode("register")}
        />
      </div>
    );
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[ui[asksPassword ? "onboarding.account.intro.online" : "onboarding.account.intro"]]} />
      <fieldset className="flex flex-col gap-3 border-0 p-0">
        <legend className="type-body mb-2 font-bold">{ui["onboarding.account.legend"]}</legend>
        <TextField
          label={ui["onboarding.account.email"]}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={made ?? email}
          readOnly={made !== undefined}
          onValueChange={(value) => {
            setEmail(value);
            setEmailDraft(value);
            setTaken(false);
          }}
          onBlur={() => {
            if (cleanEmail(email) !== "") setShowProblem(true);
          }}
          error={emailError}
          inputRef={emailInput}
        />
        {taken && (
          <>
            <ButtonSecondary type="button" onClick={() => setMode("signin")}>
              {ui["account.signin.taken"]}
            </ButtonSecondary>
            <ButtonSecondary type="button" onClick={useAnotherEmail}>
              {ui["onboarding.account.other-email"]}
            </ButtonSecondary>
          </>
        )}
        {asksPassword && (
          <TextField
            label={ui["onboarding.account.password"]}
            type="password"
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
            value={password}
            onValueChange={setPassword}
            onBlur={() => {
              if (password !== "") setShowPasswordProblem(true);
            }}
            error={passwordError}
            inputRef={passwordInput}
          />
        )}
      </fieldset>
      <RpgBox className="min-h-hit-min px-4 py-2">
        <p className="type-caption">
          {ui[made !== undefined ? "onboarding.account.created" : asksPassword ? "onboarding.account.caption.online" : "onboarding.account.caption"]}
        </p>
      </RpgBox>
      <ButtonPrimary type="submit">{ui["onboarding.next"]}</ButtonPrimary>
      {made === undefined && (
        <ButtonSecondary type="button" onClick={() => setMode("signin")}>
          {ui["account.signin.have"]}
        </ButtonSecondary>
      )}
      {limited && <LimitedLine />}
      <div>
        <PrivacyLink>{ui["onboarding.account.privacy"]}</PrivacyLink>
      </div>
    </form>
  );
}
