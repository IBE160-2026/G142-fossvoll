"use client";

import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { SKIN_RAMPS, HAIR_COLORS_HEX, SHOE_COLORS } from "@/features/hjem/art/buddy-look-art";
import { Buddy } from "@/features/hjem/Buddy";
import { RpgBox } from "@/features/kit/RpgBox";
import { Segmented } from "@/features/kit/Segmented";
import { Swatch } from "@/features/kit/Swatch";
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

/** The picker shows Buddy at 6× (whole-number scale). */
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

interface LookPickerProps {
  look: BuddyLookData;
  /** One pick, as the part of the look that changes. The owner decides what to do with it. */
  onChange: (patch: Partial<BuddyLookData>) => void;
}

/**
 * The Buddy creator picks: a live 6× preview of `look` and the groups for gender, skin, hair,
 * face, legs and shoes. Controlled: it keeps no state and saves nothing. Onboarding Step 2
 * (draft, written on NESTE) and Buddy → Utseende (saved on every tap) both use it. Renders a
 * fragment, so the owner's flex column spaces the preview and the groups.
 */
export function LookPicker({ look, onChange }: LookPickerProps) {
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
      (id) => onChange({ [key]: id === "on" }),
      (id) => ({ text: optionName(id) }),
    );
  }

  return (
    <>
      <RpgBox className="flex justify-center px-4 py-4" data-testid="buddy-preview">
        <Buddy label={ui["buddy.a11y.happy"]} look={look} scale={PREVIEW_SCALE} pose="cheer" />
      </RpgBox>

      <Segmented
        label={ui["onboarding.buddy.gender"]}
        options={GENDERS.map((id) => ({ id, label: optionName(id) }))}
        value={look.gender}
        onChange={(gender) => onChange({ gender })}
      />
      {choice("skin", SKINS, look.skin, (skin) => onChange({ skin }), (id) => ({
        colors: [SKIN_RAMPS[id].highlight, SKIN_RAMPS[id].base, SKIN_RAMPS[id].shade],
      }))}
      {choice("hair-color", HAIR_COLORS, look.hairColor, (hairColor) => onChange({ hairColor }), (id) => ({
        colors: [HAIR_COLORS_HEX[id].highlight, HAIR_COLORS_HEX[id].base],
      }))}
      {choice("hair-shape", hairShapesFor(look.gender), look.hairShape, (hairShape) => onChange({ hairShape }), (id) => ({
        text: optionName(id),
      }))}
      {toggle("headband", "headband")}
      {choice("eyes", EYES, look.eyes, (eyes) => onChange({ eyes }), (id) => ({ text: optionName(id) }))}
      {toggle("cheeks", "cheeks")}
      {toggle("moustache", "moustache")}
      {toggle("glasses", "glasses")}
      {choice("legs", LEGS, look.legs, (legs) => onChange({ legs }), (id) => ({ text: optionName(id) }))}
      {choice("shoes", SHOES, look.shoes, (shoes) => onChange({ shoes }), (id) => ({ colors: [SHOE_COLORS[id]] }))}
    </>
  );
}
