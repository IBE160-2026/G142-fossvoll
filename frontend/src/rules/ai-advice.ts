// What the AI may say (Story 6.5) and what the app does with it: ids only, checked here again
// whatever the server did. Pure: no React, no Dexie, no network.
import type { BuddyLine, Content } from "@/content";
import { applyAdaptations, MAX_ADAPTATIONS } from "./adaptations";
import type { GoalAnswers } from "./goals";
import { realityCheck, REALITY_QUESTIONS, type RealityAnswers } from "./reality-check";
import type { SplitOption } from "./split-options";

/** One option as the AI arranged it. */
export interface OptionAdvice {
  templateId: string;
  adaptations: string[];
  whyId: string | null;
}

/** The server's answer: only the parts that were asked for are set. */
export interface Advice {
  options: OptionAdvice[] | null;
  realityLineId: string | null;
}

/** The goals as a request carries them: ids and numbers, never a name. */
export interface AiGoals {
  experience?: string;
  objective?: string;
  focus: string[];
  weeklyGoal: number | null;
  equipment: string[];
}

type ContentData = Pick<Content, "exercises" | "adaptations" | "buddyLines">;

const PLAN_WHY = "plan-why";
const TOPIC_OF: Record<(typeof REALITY_QUESTIONS)[number], string> = {
  jobb: "jobb",
  "travle-helger": "travle-helger",
  barn: "barn",
  skole: "skole",
};

/**
 * The options the AI arranged, applied to the rule-based ones, or `undefined` when the advice is
 * not allowed: a template that was not offered, a template twice, fewer than two (or all but
 * what was offered), an unknown or repeated adaptation, more than two adaptations, an unknown why
 * line. Nothing is partly used: an invalid answer changes nothing.
 */
export function mergeOptionAdvice(
  base: readonly SplitOption[],
  advice: readonly OptionAdvice[] | null,
  focus: readonly string[],
  data: ContentData,
): SplitOption[] | undefined {
  if (!advice || base.length === 0) return undefined;
  const wanted = Math.min(2, base.length);
  if (advice.length < wanted || advice.length > base.length) return undefined;
  const byId = new Map(base.map((o) => [o.templateId, o]));
  const adaptationIds = new Set(data.adaptations.map((a) => a.id));
  const whyIds = new Set(data.buddyLines.filter((l) => l.category === PLAN_WHY).map((l) => l.id));
  const seen = new Set<string>();
  const merged: SplitOption[] = [];
  for (const item of advice) {
    const option = byId.get(item.templateId);
    if (!option || seen.has(item.templateId)) return undefined;
    seen.add(item.templateId);
    if (item.adaptations.length > MAX_ADAPTATIONS || new Set(item.adaptations).size !== item.adaptations.length) return undefined;
    if (!item.adaptations.every((id) => adaptationIds.has(id))) return undefined;
    if (item.whyId !== null && !whyIds.has(item.whyId)) return undefined;
    merged.push({
      ...option,
      workouts: applyAdaptations(item.adaptations, option.workouts, focus, data),
      adaptations: item.adaptations,
      ...(item.whyId ? { whyId: item.whyId } : {}),
    });
  }
  return merged;
}

/** The ids of the Reality Check lines the AI may pick for these answers (the same rule as the server). */
export function allowedRealityLineIds(
  answers: RealityAnswers,
  weeklyGoal: number | null | undefined,
  lines: readonly BuddyLine[],
): Set<string> {
  const conflict = realityCheck(answers, weeklyGoal).conflict;
  const general = lines.find((l) => l.category === (conflict ? "reality-conflict" : "reality-ok"));
  const topics = lines.filter((l) => l.category === (conflict ? "reality-conflict-topic" : "reality-ok-topic"));
  const allowed = new Set<string>(general ? [general.id] : []);
  for (const q of REALITY_QUESTIONS) {
    if (answers[q] !== true) continue;
    const line = topics.find((l) => l.topic === TOPIC_OF[q]);
    if (line) allowed.add(line.id);
  }
  const allNo = REALITY_QUESTIONS.every((q) => answers[q] === false);
  const ledig = topics.find((l) => l.topic === "ledig");
  if (!conflict && allNo && ledig) allowed.add(ledig.id);
  return allowed;
}

/** The chosen Reality Check line when it is allowed for these answers, else `undefined`. */
export function checkedRealityLine(
  id: string | null | undefined,
  answers: RealityAnswers,
  weeklyGoal: number | null | undefined,
  lines: readonly BuddyLine[],
): BuddyLine | undefined {
  if (!id || !allowedRealityLineIds(answers, weeklyGoal, lines).has(id)) return undefined;
  return lines.find((l) => l.id === id);
}

/** The goals as a request carries them: ids and numbers, no name, nothing about the User. */
export function aiGoalsOf(
  goals: GoalAnswers,
  weeklyGoal: number | null | undefined,
  equipment: readonly string[],
): AiGoals {
  return {
    ...(goals.experience ? { experience: goals.experience } : {}),
    ...(goals.objective ? { objective: goals.objective } : {}),
    focus: [...goals.focus],
    weeklyGoal: weeklyGoal ?? goals.weeklyGoal ?? null,
    equipment: [...equipment],
  };
}
