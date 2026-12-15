"use client";

import { useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { downloadMyData, type DownloadResult } from "./download-data";
import { FocusedLine } from "./FocusedLine";
import { LimitedLine } from "./LimitedLine";

const OFFLINE_LINE = buddyLine(content.buddyLines, "export-offline") ?? "";

const LINES: Record<"done" | "incomplete" | "expired" | "failed", string> = {
  done: ui["account.export.done"],
  incomplete: ui["account.export.incomplete"],
  expired: ui["account.export.expired"],
  failed: ui["account.export.failed"],
};

/**
 * "Last ned dataene mine": a button that syncs once and saves everything the server holds as a
 * file, and says how it went underneath. Offline, Buddy says the download needs a connection.
 * Used in Konto, and offered again before an account is deleted.
 */
export function DownloadData() {
  const { online } = useConnectivity();
  const announce = useStatus();
  const busy = useRef(false);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<DownloadResult | null>(null);

  const download = async () => {
    if (busy.current) return;
    if (!online) {
      setResult("offline");
      return;
    }
    busy.current = true;
    setWorking(true);
    setResult(null);
    try {
      const outcome = await downloadMyData();
      setResult(outcome);
      if (outcome === "done") announce(ui["account.export.done"]);
    } catch (cause: unknown) {
      console.error("RepRoute: could not download the data", cause);
      setResult("failed");
    } finally {
      busy.current = false;
      setWorking(false);
    }
  };

  return (
    <>
      <ButtonSecondary type="button" aria-busy={working} onClick={() => void download()}>
        {working ? ui["account.export.busy"] : ui["account.export.open"]}
      </ButtonSecondary>
      {result === "offline" && <SpeechBox pages={[OFFLINE_LINE]} />}
      {result === "limited" && <LimitedLine />}
      {result !== null && result !== "offline" && result !== "limited" && <FocusedLine>{LINES[result]}</FocusedLine>}
    </>
  );
}
