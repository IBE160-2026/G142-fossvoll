import { ApiError } from "@/api/client";
import { checkResetToken, forgotPassword, resetPassword } from "@/api/identity";

/** `sent` says nothing about whether the email has an account. */
export type RequestLinkResult = "sent" | "limited" | "offline";

/** `dead` is a link that is unknown, expired, used or replaced by a newer one. */
export type NewPasswordResult = "done" | "dead" | "invalid" | "limited" | "offline";

const DEAD_CODE = "reset_link_invalid";

export async function requestResetLink(email: string): Promise<RequestLinkResult> {
  try {
    await forgotPassword(email);
  } catch (cause: unknown) {
    if (!(cause instanceof ApiError)) throw cause;
    if (cause.status === 429) return "limited";
    if (cause.unavailable) return "offline";
  }
  return "sent";
}

/**
 * Whether the server says the link no longer works. When it cannot be asked the answer is
 * `false`: the form shows, and saving decides.
 */
export async function isDeadLink(token: string): Promise<boolean> {
  try {
    await checkResetToken(token);
    return false;
  } catch (cause: unknown) {
    return cause instanceof ApiError && cause.code === DEAD_CODE;
  }
}

/** The new password goes to the server and nowhere else. */
export async function setNewPassword(token: string, password: string): Promise<NewPasswordResult> {
  try {
    await resetPassword(token, password);
  } catch (cause: unknown) {
    if (!(cause instanceof ApiError)) throw cause;
    if (cause.code === DEAD_CODE) return "dead";
    if (cause.code === "validation_error") return "invalid";
    if (cause.status === 429) return "limited";
    return "offline";
  }
  return "done";
}
