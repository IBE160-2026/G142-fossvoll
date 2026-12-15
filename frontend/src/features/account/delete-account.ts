import { ApiError } from "@/api/client";
import { deleteAccount } from "@/api/identity";
import { leaveDeletedAccount, markAuthExpired, usableToken } from "@/data/account";

/**
 * What came of "Slett kontoen": `deleted` (the server holds nothing of the account and this phone
 * has none, but keeps its data), a `wrong` password (nothing deleted), no connection (`offline`),
 * too many tries (`limited`), a login that has run out (`expired`), or any other `failed`.
 * Anything but `deleted` changes nothing, here or on the server.
 */
export type DeleteResult = "deleted" | "wrong" | "offline" | "limited" | "expired" | "failed";

/**
 * Asks the server to delete the account and, only once it has, makes this phone an account-less
 * one with every record queued again. The password goes to the server and nowhere else.
 */
export async function deleteMyAccount(password: string): Promise<DeleteResult> {
  const token = await usableToken();
  if (!token) return "expired";
  try {
    await deleteAccount(token, password);
  } catch (cause: unknown) {
    if (!(cause instanceof ApiError)) throw cause;
    if (cause.status === 401) {
      // The same status serves a wrong password and a login the server turned down.
      if (cause.code === "invalid_credentials") return "wrong";
      await markAuthExpired();
      return "expired";
    }
    if (cause.status === 429) return "limited";
    return cause.code === "network" ? "offline" : "failed";
  }
  await leaveDeletedAccount();
  return "deleted";
}
