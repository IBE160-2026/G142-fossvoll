"use client";

import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { useGoalChanges } from "@/data/goals";
import { useSessionEvents, useStaleSessions } from "@/data/session";
import { deviceTimeZone } from "@/data/user-settings";
import { CheckIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { isoWeek } from "@/rules/iso-week";
import { localDate } from "@/rules/local-date";
import { countingDates, weeklyProgress } from "@/rules/weekly-goal";

/**
 * The Ukemål card: one pip per planned Session this Week (mint + ✓ when it counts) and the
 * line "n av m økter denne uka"; ★ when the goal is met. Derived live, never stored. Hidden
 * while the data loads and when no goal applies yet.
 */
export function UkemalCard() {
  const events = useSessionEvents();
  const stale = useStaleSessions();
  const goals = useGoalChanges();
  if (!events || !stale || !goals) return null;
  const week = isoWeek(localDate(new Date(), deviceTimeZone()));
  const progress = weeklyProgress(countingDates(events, stale), goals, week);
  if (!progress) return null;
  const { goal, count, met } = progress;
  return (
    <RpgBox as="section" aria-labelledby="ukemal-title" className="px-4 py-3">
      <h2 id="ukemal-title" className="type-pixel-label mb-2 flex items-center gap-2 uppercase">
        {ui["ukemal.title"]}
        {met && <span aria-hidden="true">★</span>}
      </h2>
      <div aria-hidden="true" className="mb-2 flex gap-1">
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className="ukemal-pip px-box px-outline" data-filled={i < count ? "true" : undefined}>
            {i < count && <CheckIcon scale={2} />}
          </span>
        ))}
      </div>
      <p className="type-caption">
        {format(ui["ukemal.line"], { n: count, goal })}
        {met && <span className="sr-only">. {ui["ukemal.met"]}</span>}
      </p>
    </RpgBox>
  );
}
