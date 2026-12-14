import type { Advice, AiGoals } from "@/rules/ai-advice";
import type { RealityAnswers } from "@/rules/reality-check";
import { postJson } from "./client";

/** What the request carries: goals, the four Reality answers and the offered template ids. Nothing else. */
export interface AdviceBody {
  goals: AiGoals;
  reality: RealityAnswers;
  offered: string[];
  ask: ("options" | "reality")[];
}

/** Asks the server for ids only; throws `ApiError` (`ai_unavailable`, `ai_invalid_output`, `network` …). */
export function fetchAdvice(token: string, body: AdviceBody, signal?: AbortSignal): Promise<Advice> {
  return postJson<Advice>("/api/ai/advice", body, token, signal);
}
