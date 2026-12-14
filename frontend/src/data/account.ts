import { db } from "./db";
import { getDeviceSetting, setDeviceSetting, useDeviceSetting } from "./device-settings";
import { ensureUserSettings } from "./user-settings";

/** Where the User's account stands on this device. */
export type AccountState =
  | { state: "loading" }
  | { state: "none" }
  | { state: "pending"; email: string }
  | { state: "account"; email: string };

/**
 * Stores the account the server just made: the token and the email, in one transaction, and
 * clears the pending email. `nextStep` also moves onboarding on (Step 1 online). The password
 * is never passed in here, so it can never be stored.
 */
export async function saveAccount(email: string, token: string, nextStep?: number): Promise<void> {
  await db.transaction("rw", db.deviceSettings, async () => {
    await setDeviceSetting("authToken", token);
    await setDeviceSetting("accountEmail", email);
    await setDeviceSetting("pendingEmail", "");
    if (nextStep !== undefined) await setDeviceSetting("onboardingStep", nextStep);
  });
}

/**
 * A fresh device: at onboarding Step 1 with nothing of its own, so its only data is the default
 * `user-settings` (and that row's outbox entry). Signing in there adopts the account instead of
 * merging with it.
 */
export async function isFreshDevice(): Promise<boolean> {
  const [step, completed] = await Promise.all([
    getDeviceSetting("onboardingStep"),
    getDeviceSetting("onboardingCompleted"),
  ]);
  if (completed === true || (step ?? 1) > 1) return false;
  const counts = await Promise.all([
    db.events.count(),
    db.sets.count(),
    db.splits.count(),
    db.workouts.count(),
    db.buddyLook.count(),
  ]);
  return counts.every((n) => n === 0);
}

/**
 * Stores a sign-in: the token and email, no pending email, and the pull cursor back at 0 (the
 * cursor belongs to an account). With `adopt` (a fresh device) it also drops the default
 * `user-settings` and its outbox entry, so the account's settings win and nothing from the
 * seed is pushed over them. Without it the device keeps its data and the outbox: the sync
 * pushes everything into the account and pulls the account's records. The password is never
 * passed in.
 */
export async function saveSignIn(email: string, token: string, { adopt }: { adopt: boolean }): Promise<void> {
  await db.transaction("rw", [db.deviceSettings, db.userSettings, db.outbox], async () => {
    await setDeviceSetting("authToken", token);
    await setDeviceSetting("accountEmail", email);
    await setDeviceSetting("pendingEmail", "");
    await setDeviceSetting("syncCursor", 0);
    if (adopt) {
      await db.outbox.clear();
      await db.userSettings.clear();
    }
  });
}

/**
 * After a fresh device has pulled the account: makes sure `user-settings` exists (an empty
 * account has none) and says whether the account already had a plan. With one, onboarding is
 * done on this device; without, it goes on at Step 2.
 */
export async function finishAdoption(): Promise<"plan" | "empty"> {
  const settings = await ensureUserSettings();
  if (settings.activeSplitId) {
    await setDeviceSetting("onboardingCompleted", true);
    return "plan";
  }
  await setDeviceSetting("onboardingStep", 2);
  return "empty";
}

/** The account state once, for code that is not a component. */
export async function loadAccount(): Promise<AccountState> {
  const [token, accountEmail, pendingEmail] = await Promise.all([
    getDeviceSetting("authToken"),
    getDeviceSetting("accountEmail"),
    getDeviceSetting("pendingEmail"),
  ]);
  return accountOf(token, accountEmail, pendingEmail);
}

function accountOf(token: string | null, accountEmail: string | null, pendingEmail: string | null): AccountState {
  if (token && accountEmail) return { state: "account", email: accountEmail };
  if (pendingEmail) return { state: "pending", email: pendingEmail };
  return { state: "none" };
}

/** Live account state: `loading` until the device settings are read. */
export function useAccount(): AccountState {
  const token = useDeviceSetting("authToken");
  const accountEmail = useDeviceSetting("accountEmail");
  const pendingEmail = useDeviceSetting("pendingEmail");
  if (token === undefined || accountEmail === undefined || pendingEmail === undefined) return { state: "loading" };
  return accountOf(token, accountEmail, pendingEmail);
}
