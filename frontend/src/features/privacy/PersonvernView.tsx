"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { StandaloneScreen } from "@/features/account/StandaloneScreen";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { RpgBox } from "@/features/kit/RpgBox";
import { arrivedFromApp } from "./arrival";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <RpgBox as="section" aria-labelledby={id} className="flex flex-col gap-2 px-4 py-3">
      <h2 id={id} className="type-body font-bold">
        {title}
      </h2>
      {children}
    </RpgBox>
  );
}

function Items({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

/**
 * `/personvern`: the full privacy note. It stands outside the tab shell and the onboarding gate,
 * so it opens from Step 1 before an account exists, on a phone that has not onboarded, and offline
 * from the precache. Back returns along the history when the User came from inside the app, and
 * otherwise goes to Hjem (which sends an unfinished onboarding to its step).
 */
export function PersonvernView() {
  const router = useRouter();
  const back = () => {
    if (arrivedFromApp()) router.back();
    else router.replace("/");
  };

  return (
    <StandaloneScreen title={ui["screen.personvern.title"]}>
      <ButtonSecondary type="button" onClick={back} className="self-start">
        {ui["personvern.back"]}
      </ButtonSecondary>
      <p>{ui["personvern.intro"]}</p>
      <Section id="stored-title" title={ui["personvern.stored.title"]}>
        <Items
          lines={[
            ui["personvern.stored.goals"],
            ui["personvern.stored.training"],
            ui["personvern.stored.buddy"],
            ui["personvern.stored.email"],
            ui["personvern.stored.push"],
          ]}
        />
      </Section>
      <Section id="where-title" title={ui["personvern.where.title"]}>
        <p>{ui["personvern.where.phone"]}</p>
        <p>{ui["personvern.where.server"]}</p>
      </Section>
      <Section id="who-title" title={ui["personvern.who.title"]}>
        <p>{ui["personvern.who.intro"]}</p>
        <Items
          lines={[
            ui["personvern.who.supabase"],
            ui["personvern.who.railway"],
            ui["personvern.who.openrouter"],
            ui["personvern.who.resend"],
          ]}
        />
        <p className="type-caption">{ui["personvern.who.push"]}</p>
      </Section>
      <Section id="keep-title" title={ui["personvern.keep.title"]}>
        <Items lines={[ui["personvern.keep.server"], ui["personvern.keep.phone"], ui["personvern.keep.reset"]]} />
      </Section>
      <Section id="rights-title" title={ui["personvern.rights.title"]}>
        <Items
          lines={[
            format(ui["personvern.rights.download"], { button: ui["account.export.open"] }),
            format(ui["personvern.rights.delete"], { button: ui["account.delete.open"] }),
            format(ui["personvern.rights.remove"], { button: ui["account.remove.open"] }),
          ]}
        />
      </Section>
    </StandaloneScreen>
  );
}
