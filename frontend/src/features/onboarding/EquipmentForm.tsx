"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { Chip } from "@/features/kit/Chip";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { buddyLine } from "@/rules/buddy-line";
import { normalizeEquipment } from "@/rules/goals";

const INTRO_LINE = buddyLine(content.buddyLines, "equipment-intro") ?? "";
const KNOWN_IDS = content.equipment.map((e) => e.id);

interface EquipmentFormProps {
  /** The ids to start from (a draft, the latest `GoalChange`, or none); unknown ids are dropped. */
  initialIds: readonly string[];
  /** NESTE with the ticked ids (maybe none); a rejection keeps the form so the next tap retries. */
  onSubmit: (ids: string[]) => Promise<void>;
  /** "Hopp over": no filter. */
  onSkip: () => Promise<void>;
  /** Called with the ids after every change (to keep a draft). */
  onChange?: (ids: string[]) => void;
}

/**
 * The Equipment form (onboarding Step 4, reused by "Endre mål"): one Chip per Equipment type
 * in content order, NESTE and "Hopp over". Equipment is optional, so neither button is ever
 * disabled and there is no error line.
 */
export function EquipmentForm({ initialIds, onSubmit, onSkip, onChange }: EquipmentFormProps) {
  const saving = useRef(false);
  const [ids, setIds] = useState<string[]>(() => normalizeEquipment(initialIds, KNOWN_IDS));

  const toggle = (id: string) => {
    const next = KNOWN_IDS.filter((k) => (k === id ? !ids.includes(k) : ids.includes(k)));
    setIds(next);
    onChange?.(next);
  };

  const run = async (action: () => Promise<void>) => {
    if (saving.current) return;
    saving.current = true;
    try {
      await action();
    } catch (cause: unknown) {
      // Nothing was written; the step stays and the next tap retries.
      console.error("RepRoute: could not save the equipment", cause);
    } finally {
      saving.current = false;
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => onSubmit(ids));
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[INTRO_LINE]} />
      <fieldset className="flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="type-body mb-2 font-bold">{ui["onboarding.equipment.legend"]}</legend>
        <div className="flex flex-wrap gap-2">
          {content.equipment.map((e) => (
            <Chip key={e.id} label={e.name} pressed={ids.includes(e.id)} onToggle={() => toggle(e.id)} />
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-3">
        <ButtonPrimary type="submit">{ui["onboarding.next"]}</ButtonPrimary>
        <ButtonSecondary onClick={() => void run(onSkip)}>{ui["onboarding.equipment.skip"]}</ButtonSecondary>
        <p className="type-caption text-center">{ui["onboarding.equipment.later"]}</p>
      </div>
    </form>
  );
}
