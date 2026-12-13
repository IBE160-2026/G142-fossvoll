"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import type { Workout } from "@/data/db";
import { startOrResumeSession } from "@/data/session";

/**
 * START ØKT: start a Session on `chosen` (or reopen the open one), then the room. No spinner and
 * no confirmation; a failed write stores nothing and the next tap retries. With no Workout to
 * start, Plan is where one is made; nothing happens while the plan or the history still loads.
 */
export function useStartSession(loaded: boolean, chosen: Workout | undefined, switched: boolean, onStarted?: () => void) {
  const router = useRouter();
  const starting = useRef(false);
  return async () => {
    if (!loaded) return;
    if (!chosen) {
      router.push("/plan");
      return;
    }
    if (starting.current) return;
    starting.current = true;
    try {
      await startOrResumeSession(chosen, undefined, switched ? "switch" : "rotation");
      onStarted?.();
      router.push("/rom");
    } catch (error: unknown) {
      console.error("RepRoute: could not start the Session", error);
    } finally {
      starting.current = false;
    }
  };
}
