"use client";

import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { useFirstSplitChosenAt, useGoalChanges } from "@/data/goals";
import { useSessionEvents, useStaleSessions } from "@/data/session";
import { deviceTimeZone } from "@/data/user-settings";
import { CheckIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { TextLink } from "@/features/kit/TextLink";
import { isoWeek } from "@/rules/iso-week";
import { localDate } from "@/rules/local-date";
import { signUpWeek } from "@/rules/signup-week";
import { calendarWindow, streaks } from "@/rules/streak";
import { countingDates, weeklyProgress } from "@/rules/weekly-goal";
import { StreakCalendar } from "./StreakCalendar";

/**
 * The Ukemål card: one pip per planned Session this Week (mint + ✓ when it counts) and the
 * line "n av m økter denne uka"; ★ when the goal is met. Derived live, never stored. Hidden
 * while the data loads and when no goal applies yet.
 */
export function UkemalCard() {
  const events = useSessionEvents();
  const stale = useStaleSessions();
  const goals = useGoalChanges();
  const splitAt = useFirstSplitChosenAt();
  if (!events || !stale || !goals || splitAt === undefined) return null;
  const timeZone = deviceTimeZone();
  const today = localDate(new Date(), timeZone);
  const week = isoWeek(today);
  const dates = countingDates(events, stale);
  const progress = weeklyProgress(dates, goals, week);
  if (!progress) return null;
  const signUp = signUpWeek(goals[0]?.effectiveFromWeek, splitAt ?? undefined, timeZone);
  const rows = calendarWindow(dates, goals, today, signUp);
  const { current, best } = streaks(dates, goals, today);
  const { goal, count, met } = progress;
  return (
    <RpgBox as="section" aria-labelledby="ukemal-title" className="px-4 py-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="ukemal-title" className="type-pixel-label flex items-center gap-2 uppercase">
          {ui["ukemal.title"]}
          {met && <span aria-hidden="true">★</span>}
        </h2>
        <p className="type-caption">
          {format(ui["ukemal.line"], { n: count, goal })}
          {met && <span className="sr-only">. {ui["ukemal.met"]}</span>}
        </p>
      </div>
      <div aria-hidden="true" className="mb-2 flex gap-1">
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className="ukemal-pip px-box px-outline" data-filled={i < count ? "true" : undefined}>
            {i < count && <CheckIcon scale={2} />}
          </span>
        ))}
      </div>
      {signUp !== undefined && <StreakCalendar rows={rows} />}
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <div>
          {current > 0 ? (
            <p className="type-body font-bold">{format(ui[current === 1 ? "streak.line.one" : "streak.line"], { n: current })}</p>
          ) : best > 0 ? (
            <p className="type-body font-bold">{ui["streak.restart"]}</p>
          ) : null}
          {best > 0 && <p className="type-caption">{format(ui[best === 1 ? "streak.best.one" : "streak.best"], { n: best })}</p>}
        </div>
        <TextLink href="/fremgang">{ui["tab.fremgang"]}</TextLink>
      </div>
    </RpgBox>
  );
}
