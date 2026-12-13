// Progress chart series for Fremgang (FR-20). Derived each time, never stored. Pure: no React,
// no Dexie, no network.
import { weeklyGoalForWeek, type GoalData } from "./goals";
import { isoWeek } from "./iso-week";
import { localDate } from "./local-date";
import { addDays, mondayOf, streaks } from "./streak";

/** How many Weeks the charts show at most, ending with the current one. */
export const CHART_WEEKS = 8;

type Goals = readonly Pick<GoalData, "weeklyGoal" | "effectiveFromWeek">[];

/** The Mondays of the Weeks from `from` (any date) to `today`'s Week, at most `CHART_WEEKS`. */
function mondays(from: string, today: string): string[] {
  const last = mondayOf(today);
  const out: string[] = [];
  for (let m = mondayOf(from); m <= last; m = addDays(m, 7)) out.push(m);
  return out.slice(-CHART_WEEKS);
}

/** The Set fields the weight chart reads. */
export interface ChartSet {
  exerciseId: string;
  weightKg: number;
  /** UTC ISO 8601. */
  loggedAt: string;
  deletedAt: string | null;
}

export interface WeightPoint {
  week: string;
  /** The heaviest live Set of the Week; `undefined` when there was none (no marker). */
  kg: number | undefined;
  /** The line's value: `kg`, else the last Week's value carried flat. */
  value: number;
  /** `kg` minus the previous Week that had a Set; `undefined` for the first or a Week without a Set. */
  change: number | undefined;
}

/**
 * The heaviest live Set of an Exercise per Week for the last (up to) 8 Weeks, starting no
 * earlier than the first Set's Week. Empty when the Exercise has no live Set. A Week by
 * `loggedAt`'s local date in `timeZone`, so edits and deletes show at once.
 */
export function weightSeries(sets: readonly ChartSet[], exerciseId: string, timeZone: string, today: string): WeightPoint[] {
  const best = new Map<string, number>();
  for (const s of sets) {
    if (s.exerciseId !== exerciseId || s.deletedAt) continue;
    const week = isoWeek(localDate(new Date(s.loggedAt), timeZone));
    best.set(week, Math.max(best.get(week) ?? 0, s.weightKg));
  }
  if (best.size === 0) return [];
  const first = [...best.keys()].sort()[0]!;
  // Walk every Week from the first Set, so a change and the carried value see earlier Weeks too.
  const all: WeightPoint[] = [];
  let carried = 0;
  let previous: number | undefined;
  const lastMonday = mondayOf(today);
  const firstMonday = mondayFromWeek(first, today);
  for (let m = firstMonday; m <= lastMonday; m = addDays(m, 7)) {
    const week = isoWeek(m);
    const kg = best.get(week);
    if (kg !== undefined) carried = kg;
    all.push({ week, kg, value: carried, change: kg !== undefined && previous !== undefined ? kg - previous : undefined });
    if (kg !== undefined) previous = kg;
  }
  return all.slice(-CHART_WEEKS);
}

/** The Monday of an ISO Week key, found by walking back from `today` (a Week never lies in the future). */
function mondayFromWeek(week: string, today: string): string {
  let m = mondayOf(today);
  while (isoWeek(m) > week) m = addDays(m, -7);
  return m;
}

export interface WeightSummary {
  /** `single`: one marker; `delta`: last minus first over `weeks`. */
  kind: "single" | "delta";
  kg: number;
  deltaKg: number;
  /** Weeks from the first marker to the current Week, inclusive. */
  weeks: number;
}

/** The chart's text summary figures, or `undefined` without a marker. */
export function weightSummary(points: readonly WeightPoint[]): WeightSummary | undefined {
  const marked = points.filter((p) => p.kg !== undefined);
  const first = marked[0];
  const last = marked[marked.length - 1];
  if (!first || !last) return undefined;
  if (marked.length === 1) return { kind: "single", kg: last.kg!, deltaKg: 0, weeks: 1 };
  return { kind: "delta", kg: last.kg!, deltaKg: last.kg! - first.kg!, weeks: points.length - points.indexOf(first) };
}

/** The default Exercise: the one with the newest live Set, else `fallback`. */
export function defaultExercise(sets: readonly (ChartSet & { id: string })[], fallback: string): string {
  let newest: (typeof sets)[number] | undefined;
  for (const s of sets) {
    if (s.deletedAt) continue;
    if (!newest || s.loggedAt > newest.loggedAt || (s.loggedAt === newest.loggedAt && s.id > newest.id)) newest = s;
  }
  return newest?.exerciseId ?? fallback;
}

export interface SessionsPoint {
  week: string;
  count: number;
  /** That Week's goal; `undefined` when none applied yet. */
  goal: number | undefined;
  /** Goal reached (extras count). */
  met: boolean;
  /** The current Week: drawn hatched, never as a miss. */
  current: boolean;
}

/**
 * Counting Sessions per Week for the last (up to) 8 Weeks, starting no earlier than the
 * sign-up Week (or the first Session's Week when there is none).
 */
export function sessionsSeries(dates: readonly string[], goals: Goals, today: string, signUp: string | undefined): SessionsPoint[] {
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(isoWeek(d), (counts.get(isoWeek(d)) ?? 0) + 1);
  const firstDate = [...dates].sort()[0];
  const start = (signUp ? mondayFromWeek(signUp, today) : undefined) ?? firstDate ?? today;
  const current = isoWeek(today);
  return mondays(start, today).map((m) => {
    const week = isoWeek(m);
    const count = counts.get(week) ?? 0;
    const goal = weeklyGoalForWeek(goals, week);
    return { week, count, goal, met: goal !== undefined && count >= goal, current: week === current };
  });
}

export interface SessionsSummary {
  sessions: number;
  weeks: number;
  /** Current Streak when it is at least 2, else 0. */
  streak: number;
}

export function sessionsSummary(points: readonly SessionsPoint[], dates: readonly string[], goals: Goals, today: string): SessionsSummary {
  const { current } = streaks(dates, goals, today);
  return { sessions: points.reduce((n, p) => n + p.count, 0), weeks: points.length, streak: current >= 2 ? current : 0 };
}

/** "Uke 46" number of an ISO Week key. */
export const weekNumber = (week: string): number => Number(week.slice(6));

/** A weight with a decimal comma: 62.5 → "62,5". */
export const kgText = (kg: number): string => String(kg).replace(".", ",");

/** A change in kg with its sign: "+2,5", "−5" (a real minus), "0". */
export function changeText(kg: number): string {
  if (kg === 0) return "0";
  return `${kg > 0 ? "+" : "−"}${kgText(Math.abs(kg))}`;
}
