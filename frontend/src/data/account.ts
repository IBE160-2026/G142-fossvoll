import { db } from "./db";
import { getDeviceSetting, setDeviceSetting, useDeviceSetting } from "./device-settings";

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
