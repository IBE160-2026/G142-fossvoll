"use client";

import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { usePlan } from "@/data/plan";
import { useSessionEvents } from "@/data/session";
import { useEarnedSetCounts } from "@/data/sets";
import { useUserName } from "@/data/user-settings";
import { useStartSession } from "@/features/hjem/use-start-session";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { CursorIcon } from "@/features/kit/icons";
import { LevelBadge } from "@/features/kit/LevelBadge";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { buddyLine } from "@/rules/buddy-line";
import { historyRows } from "@/rules/history";
import { finishesOf, level } from "@/rules/level";
import { nextWorkout } from "@/rules/rotation";
import { toRotationHistory } from "@/rules/session";
import { HistoryRow } from "./HistoryRow";
import { ProgressCharts } from "./ProgressCharts";

/** An empty chart frame: its title and a quiet line (Story 4.6 draws the charts in them). */
function ChartFrame({ title }: { title: string }) {
  return (
    <RpgBox as="section" className="flex flex-col gap-1 px-4 py-3" aria-label={title}>
      <h2 className="type-label-caps uppercase">{title}</h2>
      <p className="type-caption">{ui["fremgang.frame.empty"]}</p>
    </RpgBox>
  );
}

/**
 * Fremgang: the Level badge with "n økter fullført" and the history of finished Sessions,
 * newest first. With none, two empty chart frames, Buddy's line and START ØKT. Derived live,
 * never stored; nothing shows until the data has loaded.
 */
export function FremgangView() {
  const events = useSessionEvents();
  const earned = useEarnedSetCounts();
  const plan = usePlan();
  const name = useUserName();
  const next = plan && events ? nextWorkout(plan.workouts, toRotationHistory(events)) : undefined;
  const start = useStartSession(plan !== undefined && events !== undefined, next, false);
  const loaded = events !== undefined && earned !== undefined;
  const finishes = finishesOf(events ?? []);
  const current = level(finishes);
  const rows = loaded ? historyRows(events, earned, content) : [];
  return (
    <div className="flex flex-col gap-(--spacing-card-gap)">
      <RpgBox as="section" drop className="flex items-center gap-4 px-4 py-3">
        <LevelBadge level={current} label={ui["hud.level"]} className={loaded ? undefined : "invisible"} />
        <div className="min-w-0">
          <h1 tabIndex={-1} className="type-sheet-title">
            {ui["screen.fremgang.title"]}
          </h1>
          <p className={loaded ? undefined : "invisible"}>{format(ui["fremgang.sessions-done"], { count: current - 1 })}</p>
        </div>
      </RpgBox>
      {loaded && rows.length > 0 && <ProgressCharts />}
      {loaded && rows.length > 0 && (
        <RpgBox as="section" aria-labelledby="fremgang-history">
          <h2 id="fremgang-history" className="type-label-caps px-4 pt-3 uppercase">
            {ui["fremgang.history"]}
          </h2>
          <ul className="divide-y divide-current/20">
            {rows.map((row) => (
              <HistoryRow key={row.id} row={row} />
            ))}
          </ul>
        </RpgBox>
      )}
      {loaded && rows.length === 0 && (
        <>
          <ChartFrame title={ui["fremgang.frame.weight"]} />
          <ChartFrame title={ui["fremgang.frame.sessions"]} />
          <SpeechBox pages={[buddyLine(content.buddyLines, "fremgang-empty", name) ?? ""]} />
          <ButtonPrimary onClick={() => void start()}>
            <CursorIcon scale={3} className="mr-3 inline-block" />
            {ui["hjem.start"]}
          </ButtonPrimary>
        </>
      )}
    </div>
  );
}
