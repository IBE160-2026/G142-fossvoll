"use client";

import { useSyncExternalStore } from "react";
import { updateUserSettings, useUserSettings } from "@/data/user-settings";
import { askPermission, notificationPermission, pushSupport, subscribePermission, type Permission, type PushSupport } from "./push-client";

const noSubscribe = () => () => {};

/** What this device can do. Server render and first paint say "unsupported", then the browser answers. */
export function usePushSupport(): PushSupport {
  return useSyncExternalStore(noSubscribe, pushSupport, () => "unsupported");
}

export function usePermission(): Permission {
  return useSyncExternalStore(subscribePermission, notificationPermission, () => "unsupported");
}

export type EnableResult = "on" | "blocked";

/**
 * Turns the Monday greeting on from a tap: asks the browser for permission and, once granted,
 * stores the opt-in in `UserSettings` (the `PushRunner` then registers this device). A refusal
 * stores nothing. Throws only if the local save fails.
 */
export async function enableWeeklyGreeting(): Promise<EnableResult> {
  const permission = await askPermission();
  if (permission !== "granted") return "blocked";
  await updateUserSettings({ weeklyGreeting: true });
  return "on";
}

/** Turns it off (the `PushRunner` then drops this device's subscription). */
export async function disableWeeklyGreeting(): Promise<void> {
  await updateUserSettings({ weeklyGreeting: false });
}

/** Buddy's question on Hjem was answered. "Ja takk" refused by the browser counts as an answer too: stored as off. */
export async function answerWeeklyAsk(yes: boolean): Promise<"on" | "off" | "blocked"> {
  if (!yes) {
    await disableWeeklyGreeting();
    return "off";
  }
  const result = await enableWeeklyGreeting();
  if (result === "blocked") {
    await disableWeeklyGreeting();
    return "blocked";
  }
  return "on";
}

/** The stored choice: `undefined` while it loads, `null` when Buddy has not asked yet. */
export function useWeeklyGreeting(): boolean | null | undefined {
  const settings = useUserSettings();
  return settings === undefined ? undefined : (settings.weeklyGreeting ?? null);
}
