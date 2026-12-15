"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { useAccount } from "@/data/account";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { TextField } from "@/features/kit/TextField";
import { TextLink } from "@/features/kit/TextLink";
import { buddyLine } from "@/rules/buddy-line";
import { validatePassword } from "@/rules/password";
import { FocusedLine } from "./FocusedLine";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { LimitedLine } from "./LimitedLine";
import { PASSWORD_PROBLEM_TEXT } from "./password-text";
import { isDeadLink, setNewPassword } from "./password-reset";
import { StandaloneScreen } from "./StandaloneScreen";

const OFFLINE_LINE = buddyLine(content.buddyLines, "signin-offline") ?? "";

/** The address never changes under this view, except when it drops the used token itself. */
const subscribeNever = () => () => {};

/**
 * `/glemt-passord?token=…`, opened from the mail: one new-password field, then a link to sign in.
 * A link that is expired, used or missing says so and offers a new one.
 */
export function ResetPasswordView() {
  const { online } = useConnectivity();
  const account = useAccount();
  // Read on the client, so the page stays one static file; `null` on the server and while hydrating.
  const search = useSyncExternalStore(subscribeNever, () => window.location.search, () => null);
  const token = search === null ? undefined : (new URLSearchParams(search).get("token") ?? "");
  const passwordInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [password, setPassword] = useState("");
  const [showProblem, setShowProblem] = useState(false);
  const [offlineFailure, setOfflineFailure] = useState(false);
  const [limited, setLimited] = useState(false);
  const [dead, setDead] = useState(false);
  const [done, setDone] = useState(false);
  const [askAgain, setAskAgain] = useState(false);

  useEffect(() => {
    if (!token) return;
    let current = true;
    void isDeadLink(token).then((answer) => {
      if (current && answer) setDead(true);
    });
    return () => {
      current = false;
    };
  }, [token]);

  const problem = validatePassword(password);
  const error = showProblem && problem ? PASSWORD_PROBLEM_TEXT[problem] : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current || !token) return;
    if (problem) {
      setShowProblem(true);
      passwordInput.current?.focus();
      return;
    }
    if (!online) {
      setOfflineFailure(true);
      return;
    }
    busy.current = true;
    setOfflineFailure(false);
    setLimited(false);
    try {
      const result = await setNewPassword(token, password);
      if (result === "done") {
        setPassword("");
        setDone(true);
        // The token is spent: take it out of the address and the history.
        window.history.replaceState(null, "", window.location.pathname);
      } else if (result === "dead") {
        setDead(true);
      } else if (result === "invalid") {
        setShowProblem(true);
        passwordInput.current?.focus();
      } else if (result === "limited") {
        setLimited(true);
      } else {
        setOfflineFailure(true);
      }
    } catch (cause: unknown) {
      console.error("RepRoute: could not set the new password", cause);
    } finally {
      busy.current = false;
    }
  };

  const body = () => {
    if (done) {
      return (
        <>
          <FocusedLine>{ui["account.reset.done"]}</FocusedLine>
          <div>
            <TextLink href="/logg-inn">{ui["account.reset.signin"]}</TextLink>
          </div>
        </>
      );
    }
    if (token === undefined) return null;
    if (askAgain) {
      return <ForgotPasswordForm initialEmail={"email" in account ? account.email : ""} />;
    }
    if (dead || token === "") {
      return (
        <>
          <FocusedLine>{ui["account.reset.dead"]}</FocusedLine>
          <ButtonPrimary type="button" onClick={() => setAskAgain(true)}>
            {ui["account.reset.again"]}
          </ButtonPrimary>
        </>
      );
    }
    return (
      <form noValidate onSubmit={(event) => void submit(event)} className="flex w-full flex-col gap-3">
        {(!online || offlineFailure) && <SpeechBox pages={[OFFLINE_LINE]} />}
        <TextField
          label={ui["account.reset.password"]}
          type="password"
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          value={password}
          onValueChange={setPassword}
          onBlur={() => {
            if (password !== "") setShowProblem(true);
          }}
          error={error}
          inputRef={passwordInput}
        />
        <ButtonPrimary type="submit">{ui["account.reset.submit"]}</ButtonPrimary>
        {limited && <LimitedLine />}
      </form>
    );
  };

  return <StandaloneScreen title={ui["screen.reset.title"]}>{body()}</StandaloneScreen>;
}
