"use client";

import { useState } from "react";
import ui from "@content/ui.nb.json";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { PremiumTag } from "@/features/kit/PremiumTag";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useStatus } from "@/features/kit/StatusRegion";

const ROWS = [ui["premium.card.ai"], ui["premium.card.clothes"], ui["premium.card.room"]];

/**
 * Buddy → Premium: a mock-up. The Premium card lists what Premium will offer; its one action
 * shows Buddy's Speech box. Nothing can be bought, saved or sent.
 */
export function PremiumView() {
  const announce = useStatus();
  const [asked, setAsked] = useState(false);

  return (
    <>
      <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {ui["screen.premium.title"]}
        </h1>
        <p>{ui["premium.intro"]}</p>
      </RpgBox>
      <RpgBox as="section" drop aria-label={ui["premium.card.list"]} className="premium-card flex flex-col gap-3 px-4 py-4">
        <PremiumTag className="self-start" />
        <ul className="flex list-none flex-col gap-2 p-0">
          {ROWS.map((row) => (
            <li key={row} className="type-body font-bold">
              {row}
            </li>
          ))}
        </ul>
        <ButtonSecondary
          className="self-end"
          onClick={() => {
            if (!asked) announce(ui["premium.line"]);
            setAsked(true);
          }}
        >
          {ui["premium.action"]}
        </ButtonSecondary>
      </RpgBox>
      {asked && <SpeechBox pages={[ui["premium.line"]]} />}
    </>
  );
}
