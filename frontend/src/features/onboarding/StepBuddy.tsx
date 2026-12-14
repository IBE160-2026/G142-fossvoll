"use client";

import { useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { useAccount } from "@/data/account";
import { saveBuddyStep, saveLookDraft, saveNameDraft } from "@/data/onboarding";
import { SKIN_RAMPS, HAIR_COLORS_HEX, SHOE_COLORS } from "@/features/hjem/art/buddy-look-art";
import { Buddy } from "@/features/hjem/Buddy";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { RpgBox } from "@/features/kit/RpgBox";
import { Segmented } from "@/features/kit/Segmented";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { Swatch } from "@/features/kit/Swatch";
import { TextField } from "@/features/kit/TextField";
import { buddyLine } from "@/rules/buddy-line";
import {
  EYES,
  GENDERS,
  HAIR_COLORS,
  hairShapesFor,
  LEGS,
  SHOES,
  SKINS,
  type BuddyLookData,
} from "@/rules/buddy-look";

const PENDING_LINE = buddyLine(content.buddyLines, "account-pending") ?? "";
/** Step 2 shows Buddy at 6× (whole-number scale). */
const PREVIEW_SCALE = 6;

type OptionKey = keyof typeof ui;
const optionName = (id: string) => ui[`onboarding.buddy.option.${id}` as OptionKey] as string;

interface GroupProps {
  legend: string;
  children: ReactNode;
}

function SwatchGroup({ legend, children }: GroupProps) {
  return (
    <fieldset className="flex flex-col gap-2 border-0 p-0">
      <legend className="type-body mb-2 font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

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

  /** A group of one-of-many swatches. */
  function choice<T extends string>(
    legendId: string,
    ids: readonly T[],
    value: T,
    onPick: (id: T) => void,
    visual: (id: T) => { colors?: readonly string[]; text?: string },
  ) {
    const legend = ui[`onboarding.buddy.legend.${legendId}` as OptionKey] as string;
    return (
      <SwatchGroup legend={legend}>
        {ids.map((id) => (
          <Swatch
            key={id}
            group={legend}
            name={optionName(id)}
            selected={id === value}
            onSelect={() => onPick(id)}
            {...visual(id)}
          />
        ))}
      </SwatchGroup>
    );
  }

  /** An on/off group. */
  function toggle(legendId: string, key: "headband" | "cheeks" | "moustache" | "glasses") {
    return choice(
      legendId,
      ["on", "off"] as const,
      look[key] ? "on" : "off",
      (id) => update({ [key]: id === "on" }),
      (id) => ({ text: optionName(id) }),
    );
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-(--spacing-card-gap)">
      <SpeechBox pages={[account.state === "account" ? ui["onboarding.account.created"] : PENDING_LINE]} />
      <RpgBox className="flex justify-center px-4 py-4" data-testid="buddy-preview">
        <Buddy label={ui["buddy.a11y.happy"]} look={look} scale={PREVIEW_SCALE} pose="cheer" />
      </RpgBox>

      <Segmented
        label={ui["onboarding.buddy.gender"]}
        options={GENDERS.map((id) => ({ id, label: optionName(id) }))}
        value={look.gender}
        onChange={(gender) => update({ gender })}
      />
      {choice("skin", SKINS, look.skin, (skin) => update({ skin }), (id) => ({
        colors: [SKIN_RAMPS[id].highlight, SKIN_RAMPS[id].base, SKIN_RAMPS[id].shade],
      }))}
      {choice("hair-color", HAIR_COLORS, look.hairColor, (hairColor) => update({ hairColor }), (id) => ({
        colors: [HAIR_COLORS_HEX[id].highlight, HAIR_COLORS_HEX[id].base],
      }))}
      {choice("hair-shape", hairShapesFor(look.gender), look.hairShape, (hairShape) => update({ hairShape }), (id) => ({
        text: optionName(id),
      }))}
      {toggle("headband", "headband")}
      {choice("eyes", EYES, look.eyes, (eyes) => update({ eyes }), (id) => ({ text: optionName(id) }))}
      {toggle("cheeks", "cheeks")}
      {toggle("moustache", "moustache")}
      {toggle("glasses", "glasses")}
      {choice("legs", LEGS, look.legs, (legs) => update({ legs }), (id) => ({ text: optionName(id) }))}
      {choice("shoes", SHOES, look.shoes, (shoes) => update({ shoes }), (id) => ({ colors: [SHOE_COLORS[id]] }))}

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
