"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useOnboarding } from "@/data/onboarding";

/**
 * Guards the app routes: renders nothing until the onboarding state has loaded (no flash of
 * Hjem), and sends a User who has not finished onboarding to `/onboarding`. An unreadable
 * local store counts as no onboarding, so the shell works as before.
 */
export function OnboardingGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const state = useOnboarding();
  const needsOnboarding = state != null && !state.completed;

  useEffect(() => {
    if (needsOnboarding) router.replace("/onboarding");
  }, [needsOnboarding, router]);

  if (state === undefined || needsOnboarding) return null;
  return <>{children}</>;
}
