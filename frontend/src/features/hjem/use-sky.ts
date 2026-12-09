"use client";

import { useSyncExternalStore } from "react";
import { skyAt, type Sky } from "@/rules/sky";

const MINUTE_MS = 60_000;

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, MINUTE_MS);
  // A resumed (e.g. iOS Home Screen) app re-checks at once, not up to a minute later.
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const current = (): Sky => skyAt(new Date());
// The prerendered HTML has no local time: day until hydration.
const server = (): Sky => "day";

/** The window sky for the device's local time, re-checked every minute and when the app becomes visible. */
export function useSky(): Sky {
  return useSyncExternalStore(subscribe, current, server);
}
