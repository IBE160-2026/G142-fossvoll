import { localDate } from "@/rules/local-date";
import { isoWeek } from "@/rules/iso-week";
import { firstMissing, type GoalAnswers, type GoalData } from "@/rules/goals";
import { appendEvent, listEvents } from "./events";
import { deviceTimeZone } from "./user-settings";

/** The latest `GoalChange` written, or `null` when none exists. */
export async function loadLatestGoal(): Promise<GoalData | null> {
  const events = await listEvents("GoalChange");
  return events.at(-1)?.data ?? null;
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
