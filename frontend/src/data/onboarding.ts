import { useLiveQuery } from "dexie-react-hooks";
import { DEFAULT_LOOK, normalizeLook, type BuddyLookData } from "@/rules/buddy-look";
import { content } from "@/content";
import { answersOf, EMPTY_ANSWERS, firstMissing, normalizeAnswers, normalizeEquipment, type GoalAnswers } from "@/rules/goals";
import { normalizeReality, type RealityAnswers } from "@/rules/reality-check";
import { BUDDY_LOOK_ID, saveBuddyLook } from "./buddy-look";
import { db } from "./db";
import { getDeviceSetting, setDeviceSetting } from "./device-settings";
import { loadLatestGoal, saveEquipmentChange, saveGoalChange, saveWeeklyGoalChange } from "./goals";
import { createSplit, loadPlan, type NewSplit, type Plan } from "./plan";
import { updateUserSettings, USER_SETTINGS_ID } from "./user-settings";

/** The number of onboarding steps. */
export const ONBOARDING_STEPS = 6;

/** Where onboarding stands on this device. */
export interface OnboardingState {
  /** The current step, 1–`ONBOARDING_STEPS`. */
  step: number;
  /** The pending account's email from Step 1; empty until given. */
  email: string;
  /** Step 2's look: the draft, else the saved look, else the default. */
  look: BuddyLookData;
  /** Step 2's name text: the draft, else the saved name, else empty. */
  name: string;
  /** Step 3's answers: the draft, else the latest `GoalChange`, else none. */
  goals: GoalAnswers;
  /** Step 4's ticked Equipment ids: the draft, else the latest `GoalChange`'s, else none (unknown ids dropped). */
  equipment: string[];
  /** Step 5's answers: the draft, else none. */
  reality: RealityAnswers;
  /** The latest `GoalChange`'s Weekly Goal (what Step 5 checks), or `null` when there is none. */
  weeklyGoal: number | null;
  /** Step 6's chosen plan (the active Split with its Workouts), or `null` before Velg. */
  plan: Plan | null;
  /** Done on this device: never shown again. */
  completed: boolean;
}

const clampStep = (step: number) => Math.min(ONBOARDING_STEPS, Math.max(1, Math.trunc(step)));

/**
 * Reads the onboarding state. Completed means the `onboardingCompleted` flag, or an active
 * Split on a device with no `onboardingStep` (an install from before onboarding existed). A
 * chosen Split with a stored step is not completed: Step 6 resumes on its edit view.
 */
export async function loadOnboarding(): Promise<OnboardingState> {
  const [step, email, completedFlag, settings, lookDraft, nameDraft, savedLook, goalsDraft, equipmentDraft, realityDraft, latestGoal, plan] = await Promise.all([
    getDeviceSetting("onboardingStep"),
    getDeviceSetting("pendingEmail"),
    getDeviceSetting("onboardingCompleted"),
    db.userSettings.get(USER_SETTINGS_ID),
    getDeviceSetting("buddyLookDraft"),
    getDeviceSetting("nameDraft"),
    db.buddyLook.get(BUDDY_LOOK_ID),
    getDeviceSetting("goalsDraft"),
    getDeviceSetting("equipmentDraft"),
    getDeviceSetting("realityDraft"),
    loadLatestGoal(),
    loadPlan(),
  ]);
  return {
    step: clampStep(step ?? 1),
    email: email ?? "",
    look: lookDraft ? normalizeLook(lookDraft) : savedLook ? normalizeLook(savedLook) : DEFAULT_LOOK,
    name: nameDraft ?? settings?.name ?? "",
    goals: goalsDraft ? normalizeAnswers(goalsDraft) : latestGoal ? answersOf(latestGoal) : EMPTY_ANSWERS,
    equipment: normalizeEquipment(equipmentDraft ?? latestGoal?.equipment, content.equipment.map((e) => e.id)),
    reality: normalizeReality(realityDraft),
    weeklyGoal: latestGoal?.weeklyGoal ?? null,
    plan,
    completed: completedFlag === true || (Boolean(settings?.activeSplitId) && step === null),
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

/** Keeps Step 2's look pick as a draft on this device (resume after a reload). Not in the outbox. */
export async function saveLookDraft(look: BuddyLookData): Promise<void> {
  await setDeviceSetting("buddyLookDraft", look);
}

/** Keeps Step 2's name text as a draft on this device. Not in the outbox. */
export async function saveNameDraft(name: string): Promise<void> {
  await setDeviceSetting("nameDraft", name);
}

/**
 * Step 2's NESTE: writes the look as `BuddyLook` and the name to `UserSettings` (each with its
 * outbox entry, in its own transaction; one that is already stored writes nothing), then moves
 * to Step 3. The drafts are kept, so Back shows what was saved. If a write fails nothing moves
 * on and the next tap retries.
 */
export async function saveBuddyStep(look: BuddyLookData, name: string): Promise<void> {
  await saveBuddyLook(look);
  const trimmed = name.trim();
  const saved = (await db.userSettings.get(USER_SETTINGS_ID))?.name?.trim() ?? "";
  if (trimmed !== saved) await updateUserSettings({ name: trimmed });
  await goToStep(3);
}

/** Keeps Step 3's answers as a draft on this device (resume after a reload). Not in the outbox. */
export async function saveGoalsDraft(answers: GoalAnswers): Promise<void> {
  await setDeviceSetting("goalsDraft", normalizeAnswers(answers));
}

/**
 * Step 3's NESTE: appends a `GoalChange` (with its outbox entry) and moves to Step 4, in one
 * transaction, so a failure writes nothing and the next tap retries. Incomplete answers throw.
 * The draft is dropped: the `GoalChange` now holds the answers, so Back shows them.
 */
export async function saveGoalsStep(answers: GoalAnswers): Promise<void> {
  if (firstMissing(answers) !== undefined) throw new Error("The goals are not complete");
  await db.transaction("rw", db.events, db.outbox, db.deviceSettings, async () => {
    await saveGoalChange(answers);
    await db.deviceSettings.delete("goalsDraft");
    await goToStep(4);
  });
}

/**
 * Step 6's Velg: writes the chosen Split, its Workouts, `SplitChosen` and `activeSplitId` in
 * one transaction (see `createSplit`). A failure writes nothing and the next tap retries.
 */
export async function chooseSplit(split: NewSplit): Promise<void> {
  await createSplit(split);
}

/** Marks onboarding completed on this device: never shown again. */
export async function completeOnboarding(): Promise<void> {
  await setDeviceSetting("onboardingCompleted", true);
  // The next view mounts from the last known state: it must already say "completed".
  if (lastKnown) lastKnown = { ...lastKnown, completed: true };
}

/** Keeps Step 4's ticks as a draft on this device (resume after a reload). Not in the outbox. */
export async function saveEquipmentDraft(ids: readonly string[]): Promise<void> {
  await setDeviceSetting("equipmentDraft", normalizeEquipment(ids, content.equipment.map((e) => e.id)));
}

/**
 * Step 4's NESTE and "Hopp over": writes the Equipment on a new `GoalChange` when it changed
 * (see `saveEquipmentChange`), drops the draft and moves to Step 5, in one transaction, so a
 * failure writes nothing and the next tap retries. Skipping is `saveEquipmentStep([])`.
 */
export async function saveEquipmentStep(ids: readonly string[]): Promise<void> {
  await db.transaction("rw", db.events, db.outbox, db.deviceSettings, async () => {
    await saveEquipmentChange(ids);
    await db.deviceSettings.delete("equipmentDraft");
    await goToStep(5);
  });
}

/** Keeps Step 5's answers as a draft on this device (resume after a reload or Back). Not in the outbox. */
export async function saveRealityDraft(answers: RealityAnswers): Promise<void> {
  await setDeviceSetting("realityDraft", normalizeReality(answers));
}

/**
 * Step 5's way out: with `acceptedMax` appends a `GoalChange` with that lower Weekly Goal (see
 * `saveWeeklyGoalChange`); without it writes nothing. Then moves to Step 6, in one transaction,
 * so a failure writes nothing and the next tap retries. The draft is kept for Back.
 */
export async function finishRealityStep(acceptedMax?: number): Promise<void> {
  await db.transaction("rw", db.events, db.outbox, db.deviceSettings, async () => {
    if (acceptedMax !== undefined) await saveWeeklyGoalChange(acceptedMax);
    await goToStep(6);
  });
}
