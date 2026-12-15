import { ApiError } from "@/api/client";
import { register } from "@/api/identity";
import { saveAccount } from "@/data/account";

/**
 * What came of asking the server for an account:
 * - `created`: the token and email are stored on this device;
 * - `taken`: the email is in use, nothing was stored;
 * - `invalid`: the server did not accept the input (the form checks first, so this is rare);
 * - `limited`: too many attempts from this address, nothing was stored;
 * - `unavailable`: no connection, a server error or anything else unexpected. The caller keeps
 *   the account pending and loses nothing.
 */
export type CreateAccountResult = "created" | "taken" | "invalid" | "limited" | "unavailable";

/**
 * Registers the account and stores the token. The password goes to the server and nowhere
 * else. `nextStep` also moves onboarding on (Step 1). A failed local write throws.
 */
export async function createAccount(email: string, password: string, nextStep?: number): Promise<CreateAccountResult> {
  let result;
  try {
    result = await register(email, password);
  } catch (cause: unknown) {
    if (cause instanceof ApiError) {
      if (cause.code === "email_taken") return "taken";
      if (cause.code === "validation_error") return "invalid";
      if (cause.status === 429) return "limited";
    }
    return "unavailable";
  }
  await saveAccount(result.user.email, result.token, result.user.id, nextStep);
  return "created";
}
