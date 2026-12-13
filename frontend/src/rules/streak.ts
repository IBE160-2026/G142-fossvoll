// Streak, rest Weeks, milestones and the 4-Week calendar window (FR-18). Derived from the
// counting Sessions and the goal history, never stored (AR-7). Pure: no React, no Dexie.
import { weeklyGoalForWeek, type GoalData } from "./goals";
import { isoWeek } from "./iso-week";

type Goals = readonly Pick<GoalData, "weeklyGoal" | "effectiveFromWeek">[];

const DAY_MS = 86_400_000;
const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** `date` (YYYY-MM-DD) moved by `days` calendar days. */
export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * DAY_MS);
}

/** The Monday of the ISO Week that contains `date`. */
export function mondayOf(date: string): string {
  const weekday = new Date(toUtc(date)).getUTCDay() || 7;
  return addDays(date, 1 - weekday);
}

/** Counting Sessions per ISO Week. */
export function perWeek(dates: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(isoWeek(d), (counts.get(isoWeek(d)) ?? 0) + 1);
  return counts;
}

/** The Streak figures: Weeks in a row with the goal met. */
export interface Streaks {
  current: number;
  best: number;
}

/**
 * Current and best Streak. A Week is met when its counting Sessions reach that Week's goal
 * (extras count). The current Week counts once met and never breaks the Streak while it is
 * unmet; a past Week that is not met ends it. `today` is the local date (YYYY-MM-DD).
 */
export function streaks(dates: readonly string[], goals: Goals, today: string): Streaks {
  if (dates.length === 0) return { current: 0, best: 0 };
  const counts = perWeek(dates);
  const currentWeek = isoWeek(today);
  let monday = mondayOf([...dates].sort()[0]);
  let run = 0;
  let best = 0;
  for (let week = isoWeek(monday); week <= currentWeek; monday = addDays(monday, 7), week = isoWeek(monday)) {
    const goal = weeklyGoalForWeek(goals, week);
    const met = goal !== undefined && (counts.get(week) ?? 0) >= goal;
    if (met) {
      run += 1;
      best = Math.max(best, run);
    } else if (week !== currentWeek) {
      run = 0;
    }
  }
  return { current: run, best };
}

/** The Streak length when it sits on a milestone (4, 8, 12, 16 …), else `undefined`. */
export function milestoneOf(streak: number): number | undefined {
  return streak > 0 && streak % 4 === 0 ? streak : undefined;
}

/** The milestone a finish reached: the Streak grew onto one; `undefined` otherwise. */
export function reachedMilestone(before: Streaks, after: Streaks): number | undefined {
  return after.current > before.current ? milestoneOf(after.current) : undefined;
}

export type DayState = "trained" | "rest" | "today" | "future";

export interface CalendarDay {
  date: string;
  state: DayState;
  /** A counting Session that day (also true for today). */
  trained: boolean;
}

export interface CalendarWeek {
  /** ISO Week key, e.g. "2026-W50". */
  week: string;
  /** The ISO Week number, e.g. 50. */
  number: number;
  days: CalendarDay[];
  count: number;
  /** `undefined` when no goal applied yet. */
  goal: number | undefined;
  met: boolean;
  /** A past Week with no counting Session. */
  rest: boolean;
}

/**
 * The last `weeks` Weeks Mon–Sun, oldest first, ending with the current Week and never
 * reaching before the sign-up Week (`undefined` = no limit).
 */
export function calendarWindow(
  dates: readonly string[],
  goals: Goals,
  today: string,
  signUp: string | undefined,
  weeks = 4,
): CalendarWeek[] {
  const trained = new Set(dates);
  const counts = perWeek(dates);
  const currentWeek = isoWeek(today);
  const rows: CalendarWeek[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const monday = addDays(mondayOf(today), -7 * i);
    const week = isoWeek(monday);
    if (signUp !== undefined && week < signUp) continue;
    const count = counts.get(week) ?? 0;
    const goal = weeklyGoalForWeek(goals, week);
    const days = Array.from({ length: 7 }, (_, d): CalendarDay => {
      const date = addDays(monday, d);
      const did = trained.has(date);
      const state: DayState = date === today ? "today" : date > today ? "future" : did ? "trained" : "rest";
      return { date, state, trained: did };
    });
    rows.push({
      week,
      number: Number(week.slice(6)),
      days,
      count,
      goal,
      met: goal !== undefined && count >= goal,
      rest: week < currentWeek && count === 0,
    });
  }
  return rows;
}
