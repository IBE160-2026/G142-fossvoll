import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { getDeviceSetting, setDeviceSetting } from "./device-settings";
import { ensureSeedPlan } from "./plan";
import { USER_SETTINGS_ID } from "./user-settings";

/** The number of onboarding steps. */
export const ONBOARDING_STEPS = 6;

/** Where onboarding stands on this device. */
export interface OnboardingState {
  /** The current step, 1–`ONBOARDING_STEPS`. */
  step: number;
  /** The pending account's email from Step 1; empty until given. */
  email: string;
  /** Done on this device: never shown again. */
  completed: boolean;
}

const clampStep = (step: number) => Math.min(ONBOARDING_STEPS, Math.max(1, Math.trunc(step)));

/**
 * Reads the onboarding state. A device whose `user-settings` already has an active Split
 * (an install from before onboarding existed) counts as completed.
 */
export async function loadOnboarding(): Promise<OnboardingState> {
  const [step, email, completedFlag, settings] = await Promise.all([
    getDeviceSetting("onboardingStep"),
    getDeviceSetting("pendingEmail"),
    getDeviceSetting("onboardingCompleted"),
    db.userSettings.get(USER_SETTINGS_ID),
  ]);
  return {
    step: clampStep(step ?? 1),
    email: email ?? "",
    completed: completedFlag === true || Boolean(settings?.activeSplitId),
  };
}

/** The last state read in this page visit: a view that mounts later starts from it, not blank. */
let lastKnown: OnboardingState | null | undefined;

/**
 * Live onboarding state: `undefined` while loading the first time, `null` when the local
 * store is unreadable (the shell then works as before, without onboarding), so it never
 * throws. Later mounts (a new view after a route change) start from the last known state,
 * so a view's own `<h1>` is there for the focus move on arrival.
 */
export function useOnboarding(): OnboardingState | null | undefined {
  return useLiveQuery(
    async () => {
      try {
        lastKnown = await loadOnboarding();
      } catch {
        lastKnown = null;
      }
      return lastKnown;
    },
    [],
    lastKnown,
  );
}

/** Moves to a step (1–6), keeping every answer. Device-local, never in the outbox. */
export async function goToStep(step: number): Promise<void> {
  await setDeviceSetting("onboardingStep", clampStep(step));
}

/** Stores the pending account's email and moves to Step 2, in one transaction. */
export async function saveEmail(email: string): Promise<void> {
  await db.transaction("rw", db.deviceSettings, async () => {
    await setDeviceSetting("pendingEmail", email);
    await setDeviceSetting("onboardingStep", 2);
  });
}

/**
 * Interim end of onboarding (until Story 2.6 writes the chosen Split): seeds the temporary
 * plan, then marks onboarding completed. A failed seed stores nothing and the flag stays unset.
 */
export async function completeOnboardingInterim(): Promise<void> {
  await ensureSeedPlan();
  await setDeviceSetting("onboardingCompleted", true);
}
