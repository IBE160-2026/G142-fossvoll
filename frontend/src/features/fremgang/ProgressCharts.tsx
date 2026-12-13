"use client";

import { useState } from "react";
import { content } from "@/content";
import { useFirstSplitChosenAt, useGoalChanges } from "@/data/goals";
import { usePlan } from "@/data/plan";
import { useSessionEvents, useStaleSessions } from "@/data/session";
import { useLiveSets } from "@/data/sets";
import { deviceTimeZone } from "@/data/user-settings";
import { localDate } from "@/rules/local-date";
import { defaultExercise, sessionsSeries, sessionsSummary, weightSeries } from "@/rules/progress";
import { nextWorkout } from "@/rules/rotation";
import { toRotationHistory } from "@/rules/session";
import { signUpWeek } from "@/rules/signup-week";
import { countingDates } from "@/rules/weekly-goal";
import { SessionsChart } from "./SessionsChart";
import { WeightChart } from "./WeightChart";

/**
 * Fremgang's two charts, derived live from the Sets, the counting Sessions and the goal history
 * (nothing stored). Hidden until everything has loaded.
 */
export function ProgressCharts() {
  const sets = useLiveSets();
  const events = useSessionEvents();
  const stale = useStaleSessions();
  const goals = useGoalChanges();
  const splitAt = useFirstSplitChosenAt();
  const plan = usePlan();
  const [picked, setPicked] = useState<string | undefined>();
  if (!sets || !events || !stale || !goals || splitAt === undefined) return null;
  const timeZone = deviceTimeZone();
  const today = localDate(new Date(), timeZone);
  const next = plan ? nextWorkout(plan.workouts, toRotationHistory(events)) : undefined;
  const exerciseId = picked ?? defaultExercise(sets, next?.exercises[0]?.exerciseId ?? content.exercises[0]!.id);
  const dates = countingDates(events, stale);
  const signUp = signUpWeek(goals[0]?.effectiveFromWeek, splitAt ?? undefined, timeZone);
  const points = sessionsSeries(dates, goals, today, signUp);
  return (
    <>
      <WeightChart exerciseId={exerciseId} points={weightSeries(sets, exerciseId, timeZone, today)} onPick={setPicked} />
      <SessionsChart points={points} summary={sessionsSummary(points, dates, goals, today)} />
    </>
  );
}
