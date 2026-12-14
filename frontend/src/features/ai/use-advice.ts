"use client";

import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import { content } from "@/content";
import { fetchAdvice } from "@/api/ai";
import { useDeviceSetting } from "@/data/device-settings";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { checkedRealityLine, mergeOptionAdvice, type AiGoals } from "@/rules/ai-advice";
import { firstUnanswered, type RealityAnswers } from "@/rules/reality-check";
import type { SplitOption } from "@/rules/split-options";
import type { BuddyLine } from "@/content";

/** `NEXT_PUBLIC_FEATURE_AI=false` turns the AI off in the client (the backend has `FEATURE_AI`). */
export const AI_FEATURE_ON = process.env.NEXT_PUBLIC_FEATURE_AI !== "false";
/** An answer later than this is not used. */
export const AI_TIMEOUT_MS = 5000;

const OFFLINE_LINE = buddyLine(content.buddyLines, "ai-offline") ?? "";

/** Whether the AI can be asked now: the feature is on, a login that works, and a connection. */
function useAiReady(): { ready: boolean; token: string | null } {
  const token = useDeviceSetting("authToken");
  const expired = useDeviceSetting("authExpired");
  const { online } = useConnectivity();
  // `expired` is `undefined` only while loading, when there is no token either.
  const ready = AI_FEATURE_ON && Boolean(token) && expired !== true;
  return { ready: ready && online, token: token ?? null };
}

/** Asks with a time limit; resolves `undefined` for any failure (nothing is announced). */
function useAdviceRequest() {
  return useMemo(
    () => async <T,>(ask: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
      try {
        return await ask(controller.signal);
      } catch {
        return undefined;
      } finally {
        clearTimeout(timer);
      }
    },
    [],
  );
}

// The "needs a connection" line belongs to the first screen that claims it, once per session.
let noticeOwner: string | null = null;
const noticeListeners = new Set<() => void>();
const subscribeNotice = (listener: () => void) => {
  noticeListeners.add(listener);
  return () => {
    noticeListeners.delete(listener);
  };
};
const noticeOwnerNow = () => noticeOwner;
const noNotice = () => null;

/** For tests: lets the "needs a connection" line show again. */
export function resetAiNotice(): void {
  noticeOwner = null;
  noticeListeners.forEach((listener) => listener());
}

/**
 * Buddy's line that personal touches need a connection: shown once per session, on the first
 * screen that would ask the AI and is open with no connection (and the feature on), for as
 * long as that screen stays. Nothing is said without a token or with the feature off.
 * `active` is whether such a screen is showing.
 */
export function useAiOfflineNotice(active: boolean): string | undefined {
  const announce = useStatus();
  const { online } = useConnectivity();
  const id = useId();
  const owner = useSyncExternalStore(subscribeNotice, noticeOwnerNow, noNotice);
  useEffect(() => {
    if (!active || online || !AI_FEATURE_ON || noticeOwner !== null) return;
    noticeOwner = id;
    noticeListeners.forEach((listener) => listener());
    announce(OFFLINE_LINE);
  }, [active, online, id, announce]);
  return owner === id ? OFFLINE_LINE : undefined;
}

/**
 * The Split options with the AI's arrangement applied when a valid answer arrives in time and
 * before a choice is made; until then, and whenever it fails or is not allowed, the rule-based
 * options. `adapted` says the options are the AI's.
 */
export function useAdvisedOptions(
  base: SplitOption[],
  goals: AiGoals,
  reality: RealityAnswers,
): { options: SplitOption[]; adapted: boolean } {
  const { ready, token } = useAiReady();
  const request = useAdviceRequest();
  const [advised, setAdvised] = useState<{ key: string; options: SplitOption[] } | null>(null);
  const key = JSON.stringify([base.map((o) => o.templateId), goals, reality]);

  useEffect(() => {
    if (!ready || !token || base.length === 0) return;
    let live = true;
    void request((signal) =>
      fetchAdvice(token, { goals, reality, offered: base.map((o) => o.templateId), ask: ["options"] }, signal),
    ).then((advice) => {
      const merged = live && advice ? mergeOptionAdvice(base, advice.options, goals.focus, content) : undefined;
      if (merged) setAdvised({ key, options: merged });
    });
    return () => {
      live = false;
    };
    // `key` stands for base, goals and reality.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, token, request]);

  return advised?.key === key ? { options: advised.options, adapted: true } : { options: base, adapted: false };
}

/**
 * The Reality Check line the AI picked for four answers, when it arrives in time and is allowed
 * for them; `undefined` otherwise (the fixed line is used). Asked when the fourth answer is given.
 */
export function useAdvisedRealityLine(
  answers: RealityAnswers,
  weeklyGoal: number | null,
  goals: AiGoals | undefined,
): BuddyLine | undefined {
  const { ready, token } = useAiReady();
  const request = useAdviceRequest();
  const [picked, setPicked] = useState<{ key: string; line: BuddyLine } | null>(null);
  const complete = firstUnanswered(answers) === undefined;
  const key = JSON.stringify([answers, weeklyGoal, goals]);

  useEffect(() => {
    if (!ready || !token || !goals || !complete) return;
    let live = true;
    void request((signal) => fetchAdvice(token, { goals, reality: answers, offered: [], ask: ["reality"] }, signal)).then(
      (advice) => {
        const line = live ? checkedRealityLine(advice?.realityLineId, answers, weeklyGoal, content.buddyLines) : undefined;
        if (line) setPicked({ key, line });
      },
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, token, complete, request]);

  return picked?.key === key ? picked.line : undefined;
}
