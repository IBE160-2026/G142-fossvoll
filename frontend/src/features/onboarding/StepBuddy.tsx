"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { useAccount } from "@/data/account";
import { saveBuddyStep, saveLookDraft, saveNameDraft } from "@/data/onboarding";
import { LookPicker } from "@/features/buddy/LookPicker";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { TextField } from "@/features/kit/TextField";
import { buddyLine } from "@/rules/buddy-line";
import type { BuddyLookData } from "@/rules/buddy-look";

const PENDING_LINE = buddyLine(content.buddyLines, "account-pending") ?? "";

/**
 * Step 2 Møt Buddy: a live 6× preview of Buddy and the picks (gender, skin, hair, face, legs
 * and shoes), plus what he should call the User. Every tap applies at once and is kept as a
 * draft on this device (resume after a reload); NESTE writes the look as `BuddyLook` and the
 * name to `UserSettings`. The name is optional.
 */
export function StepBuddy({ initialLook, initialName }: { initialLook: BuddyLookData; initialName: string }) {
  const account = useAccount();
  const saving = useRef(false);
  const [look, setLook] = useState(initialLook);
  const [name, setName] = useState(initialName);

  const update = (patch: Partial<BuddyLookData>) => {
    const next = { ...look, ...patch };
    setLook(next);
    saveLookDraft(next).catch((cause: unknown) => console.error("RepRoute: could not keep the look draft", cause));
  };

  const updateName = (value: string) => {
    setName(value);
    saveNameDraft(value).catch((cause: unknown) => console.error("RepRoute: could not keep the name draft", cause));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving.current) return;
    saving.current = true;
    try {
      await saveBuddyStep(look, name);
    } catch (cause: unknown) {
      // Nothing moved on; the step stays and the next tap retries.
      console.error("RepRoute: could not save Buddy's look", cause);
    } finally {
      saving.current = false;
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[account.state === "account" ? ui["onboarding.account.created"] : PENDING_LINE]} />
      <LookPicker look={look} onChange={update} />

      <fieldset className="flex flex-col gap-3 border-0 p-0">
        <legend className="type-body mb-2 font-bold">{ui["onboarding.buddy.name.legend"]}</legend>
        <TextField
          label={ui["onboarding.buddy.name.label"]}
          type="text"
          autoComplete="given-name"
          value={name}
          onValueChange={updateName}
        />
      </fieldset>
      <ButtonPrimary type="submit">{ui["onboarding.next"]}</ButtonPrimary>
    </form>
  );
}
