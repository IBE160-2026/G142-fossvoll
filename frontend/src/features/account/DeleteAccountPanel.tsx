"use client";

import { useEffect, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { TextField } from "@/features/kit/TextField";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { deleteMyAccount, type DeleteResult } from "./delete-account";
import { DownloadData } from "./DownloadData";
import { FocusedLine } from "./FocusedLine";
import { LimitedLine } from "./LimitedLine";

const OFFLINE_LINE = buddyLine(content.buddyLines, "delete-offline") ?? "";

const LINES: Record<"wrong" | "expired" | "failed", string> = {
  wrong: ui["account.delete.wrong"],
  expired: ui["account.delete.expired"],
  failed: ui["account.delete.failed"],
};

/**
 * "Slett kontoen", in place in Konto and in two steps. First what is deleted, with "Last ned
 * dataene mine" offered, and "Fortsett". Then the password and "Ja, slett kontoen". Nothing is
 * deleted before that last tap, and nothing in either step is the default: no focus on a
 * button, and Enter in the password field does nothing. The phone keeps its own data.
 */
export function DeleteAccountPanel({ onClose }: { onClose: () => void }) {
  const { online } = useConnectivity();
  const announce = useStatus();
  const busy = useRef(false);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"warn" | "confirm" | "done">("warn");
  const [password, setPassword] = useState("");
  const [result, setResult] = useState<Exclude<DeleteResult, "deleted"> | null>(null);
  const [showMissing, setShowMissing] = useState(false);
  const [working, setWorking] = useState(false);
  // Each refusal is rendered afresh, so its line takes focus again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (step === "confirm") passwordInput.current?.focus();
  }, [step]);

  const confirm = async () => {
    if (busy.current) return;
    if (password === "") {
      setShowMissing(true);
      passwordInput.current?.focus();
      return;
    }
    if (!online) {
      setResult("offline");
      setAttempt((n) => n + 1);
      return;
    }
    busy.current = true;
    setWorking(true);
    setResult(null);
    try {
      const outcome = await deleteMyAccount(password);
      if (outcome === "deleted") {
        setPassword("");
        setStep("done");
        announce(ui["account.delete.done"]);
      } else {
        setResult(outcome);
        setAttempt((n) => n + 1);
        if (outcome === "wrong") {
          setPassword("");
          requestAnimationFrame(() => passwordInput.current?.focus());
        }
      }
    } catch (cause: unknown) {
      console.error("RepRoute: could not delete the account", cause);
      setResult("failed");
      setAttempt((n) => n + 1);
    } finally {
      busy.current = false;
      setWorking(false);
    }
  };

  if (step === "done") {
    return (
      <div className="flex flex-col gap-2">
        <FocusedLine>{ui["account.delete.done"]}</FocusedLine>
        <ButtonSecondary type="button" onClick={onClose}>
          {ui["account.delete.close"]}
        </ButtonSecondary>
      </div>
    );
  }

  if (step === "warn") {
    return (
      <div className="flex flex-col gap-2" role="group" aria-label={ui["account.delete.open"]}>
        <FocusedLine>{ui["account.delete.warning"]}</FocusedLine>
        <p>{ui["account.delete.keeps"]}</p>
        <DownloadData />
        <ButtonSecondary type="button" onClick={onClose}>
          {ui["account.delete.cancel"]}
        </ButtonSecondary>
        <ButtonSecondary type="button" onClick={() => setStep("confirm")}>
          {ui["account.delete.continue"]}
        </ButtonSecondary>
      </div>
    );
  }

  const passwordError = showMissing && password === "" ? ui["account.delete.password-missing"] : undefined;
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={ui["account.delete.open"]}>
      <p>{ui["account.delete.password-intro"]}</p>
      <TextField
        label={ui["onboarding.account.password"]}
        type="password"
        autoComplete="current-password"
        autoCapitalize="none"
        spellCheck={false}
        value={password}
        onValueChange={(value) => {
          setPassword(value);
          setShowMissing(false);
        }}
        error={passwordError}
        inputRef={passwordInput}
        // Enter must never delete an account.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      {result === "offline" && <SpeechBox key={attempt} pages={[OFFLINE_LINE]} />}
      {result === "limited" && <LimitedLine key={attempt} />}
      {result !== null && result !== "offline" && result !== "limited" && (
        <FocusedLine key={attempt}>{LINES[result]}</FocusedLine>
      )}
      <ButtonSecondary type="button" onClick={onClose}>
        {ui["account.delete.cancel"]}
      </ButtonSecondary>
      <ButtonSecondary type="button" aria-busy={working} onClick={() => void confirm()}>
        {working ? ui["account.delete.busy"] : ui["account.delete.yes"]}
      </ButtonSecondary>
    </div>
  );
}
