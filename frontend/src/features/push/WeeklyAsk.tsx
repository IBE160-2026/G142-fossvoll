"use client";

import { useEffect, useRef } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { answerWeeklyAsk } from "./use-weekly-greeting";

export const WEEKLY_ASK_LINE = buddyLine(content.buddyLines, "weekly-ask") ?? "";
const REPLY = {
  on: buddyLine(content.buddyLines, "weekly-yes") ?? "",
  off: buddyLine(content.buddyLines, "weekly-no") ?? "",
  blocked: buddyLine(content.buddyLines, "weekly-blocked") ?? "",
} as const;

/**
 * The buttons under Buddy's one-time question on Hjem: "Vil du ha en hilsen fra meg hver
 * mandag?" Either answer is stored in `UserSettings` and the question never comes back. "Ja
 * takk" asks the browser for permission (from this tap). Buddy's reply is announced and handed
 * to Hjem to show in the Speech box for this visit.
 */
export function WeeklyAsk({ onReply }: { onReply: (line: string) => void }) {
  const announce = useStatus();
  const busy = useRef(false);

  useEffect(() => {
    announce(WEEKLY_ASK_LINE);
  }, [announce]);

  const answer = async (yes: boolean) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const line = REPLY[await answerWeeklyAsk(yes)];
      announce(line);
      onReply(line);
    } catch (cause: unknown) {
      console.error("RepRoute: could not save the answer", cause);
      announce(ui["innstillinger.varsler.failed"]);
    } finally {
      busy.current = false;
    }
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <ButtonPrimary type="button" onClick={() => void answer(true)}>
        {ui["weekly.yes"]}
      </ButtonPrimary>
      <ButtonSecondary type="button" onClick={() => void answer(false)}>
        {ui["weekly.no"]}
      </ButtonSecondary>
    </div>
  );
}
