import { useLiveQuery } from "dexie-react-hooks";
import { localDate } from "@/rules/local-date";
import { isoWeek } from "@/rules/iso-week";
import { content } from "@/content";
import { answersDiffer, firstMissing, normalizeEquipment, validWeeklyGoal, type GoalAnswers, type GoalData } from "@/rules/goals";
import { appendEvent, listEvents } from "./events";
import { deviceTimeZone } from "./user-settings";

/** The latest `GoalChange` written, or `null` when none exists. */
export async function loadLatestGoal(): Promise<GoalData | null> {
  const events = await listEvents("GoalChange");
  return events.at(-1)?.data ?? null;
}

/** The User's Equipment ids from the latest goal; `null` while loading, with no goal or no list, or when the read fails. */
export function useLatestEquipment(): readonly string[] | null {
  return (
    useLiveQuery(
      () =>
        loadLatestGoal()
          .then((goal) => goal?.equipment ?? null)
          .catch(() => null),
      [],
      null,
    ) ?? null
  );
}

/**
 * Appends a `GoalChange` (event + outbox entry in one transaction; joins a caller's
 * transaction) from complete answers. It is effective from the ISO Week of `now` in the
 * device time zone. Equipment is carried over from the previous `GoalChange` (Story 2.4 sets
 * it). Incomplete answers throw and write nothing. Past `GoalChange`s are never edited.
 */
export async function saveGoalChange(
  answers: GoalAnswers,
  now: Date = new Date(),
  timeZone: string = deviceTimeZone(),
): Promise<GoalData> {
  if (firstMissing(answers) !== undefined) throw new Error("The goals are not complete");
  const previous = await loadLatestGoal();
  const data: GoalData = {
    experience: answers.experience!,
    objective: answers.objective!,
    focus: [...answers.focus],
    weeklyGoal: answers.weeklyGoal!,
    ...(previous?.equipment ? { equipment: [...previous.equipment] } : {}),
    effectiveFromWeek: isoWeek(localDate(now, timeZone)),
  };
  await appendEvent("GoalChange", data, now.toISOString());
  return data;
}

/**
 * "Endre mål" step 1: like `saveGoalChange`, but writes nothing when the answers equal the latest
 * goal (past `GoalChange`s are never edited, and an unchanged form adds no noise). With no goal
 * yet it writes the first one. Returns whether an event was appended.
 */
export async function saveGoalsChange(
  answers: GoalAnswers,
  now: Date = new Date(),
  timeZone: string = deviceTimeZone(),
): Promise<boolean> {
  if (firstMissing(answers) !== undefined) throw new Error("The goals are not complete");
  const previous = await loadLatestGoal();
  if (previous && !answersDiffer(answers, previous)) return false;
  await saveGoalChange(answers, now, timeZone);
  return true;
}

/**
 * Equipment step: appends a `GoalChange` copying the latest goal's answers plus the ticked
 * Equipment (unknown ids dropped), effective from the current ISO Week. With nothing ticked
 * ("no filter"): writes nothing when the latest goal has no equipment, else appends one
 * without `equipment` (the clearing event). Ticking the same set again writes nothing. With
 * no goal yet, ticks throw (nothing is written). Returns whether an event was appended.
 */
export async function saveEquipmentChange(
  ids: readonly string[],
  now: Date = new Date(),
  timeZone: string = deviceTimeZone(),
): Promise<boolean> {
  const known = content.equipment.map((e) => e.id);
  const wanted = normalizeEquipment(ids, known);
  const previous = await loadLatestGoal();
  if (!previous) {
    // Nothing to attach ticks to: fail loudly rather than drop them; no ticks is a no-op.
    if (wanted.length > 0) throw new Error("There is no goal to attach the equipment to");
    return false;
  }
  const current = normalizeEquipment(previous.equipment, known);
  if (wanted.length === current.length && wanted.every((id, i) => id === current[i])) {
    // Nothing changed. (A stored list of only unknown ids counts as none.)
    if (wanted.length > 0 || previous.equipment === undefined) return false;
  }
  const { equipment: _old, ...rest } = previous;
  void _old;
  const data: GoalData = {
    ...rest,
    focus: [...previous.focus],
    ...(wanted.length > 0 ? { equipment: wanted } : {}),
    effectiveFromWeek: isoWeek(localDate(now, timeZone)),
  };
  await appendEvent("GoalChange", data, now.toISOString());
  return true;
}

/**
 * Reality Check: appends a `GoalChange` copying the latest goal (Equipment included) with a
 * lower Weekly Goal, effective from the current ISO Week (event + outbox entry in one
 * transaction; joins a caller's transaction). Writes nothing when the Weekly Goal is already
 * that. With no goal yet, or an invalid number, it throws. Returns whether an event was appended.
 */
export async function saveWeeklyGoalChange(
  weeklyGoal: number,
  now: Date = new Date(),
  timeZone: string = deviceTimeZone(),
): Promise<boolean> {
  if (!validWeeklyGoal(weeklyGoal)) throw new Error("The Weekly Goal is not valid");
  const previous = await loadLatestGoal();
  if (!previous) throw new Error("There is no goal to change");
  if (previous.weeklyGoal === weeklyGoal) return false;
  const data: GoalData = {
    ...previous,
    focus: [...previous.focus],
    ...(previous.equipment ? { equipment: [...previous.equipment] } : {}),
    weeklyGoal,
    effectiveFromWeek: isoWeek(localDate(now, timeZone)),
  };
  await appendEvent("GoalChange", data, now.toISOString());
  return true;
}

/**
 * Every `GoalChange` in written order (Weekly Goal history): `undefined` while loading, `[]` when the
 * store is unreadable. Read goals per Week through `weeklyGoalForWeek`.
 */
export function useGoalChanges(): GoalData[] | undefined {
  return useLiveQuery(async () => {
    try {
      return (await listEvents("GoalChange")).map((e) => e.data);
    } catch {
      return [];
    }
  }, []);
}

/** When the first `SplitChosen` was written (UTC ISO): `undefined` while loading, `null` when none or unreadable. */
export function useFirstSplitChosenAt(): string | null | undefined {
  return useLiveQuery(async () => {
    try {
      return (await listEvents("SplitChosen"))[0]?.occurredAt ?? null;
    } catch {
      return null;
    }
  }, []);
}
