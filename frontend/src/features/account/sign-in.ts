import { ApiError } from "@/api/client";
import { login } from "@/api/identity";
import { finishAdoption, isFreshDevice, saveSignIn } from "@/data/account";
import { syncEngine } from "@/sync";

/** What came of a sign-in: `wrong` credentials, no connection (`offline`), or `signed-in`. */
export type SignInResult = "signed-in" | "wrong" | "offline";

/**
 * Signs in and merges. The token is stored and the pull restarts at 0. A fresh device adopts
 * the account (its seed settings are dropped) and, if the account already has a plan, is done
 * with onboarding; a device with data of its own pushes it all into the account and pulls the
 * account's records (the merge rules are the sync's: whole-record last-write-wins, events a
 * union). Waits for that first sync, since signing in is something the User asked for. The
 * password goes to the server and nowhere else.
 */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  let answer;
  try {
    answer = await login(email, password);
  } catch (cause: unknown) {
    if (cause instanceof ApiError) return cause.unavailable ? "offline" : "wrong";
    throw cause;
  }
  const fresh = await isFreshDevice();
  await saveSignIn(answer.user.email, answer.token, { adopt: fresh });
  const synced = await syncEngine.trigger();
  // If the pull did not happen (the connection dropped), the sync retries later; a fresh device
  // then leaves onboarding by itself once the account's plan arrives.
  if (fresh && synced) await finishAdoption();
  return "signed-in";
}
