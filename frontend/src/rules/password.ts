/** Why a new password cannot be used, or `null` when it can. */
export type PasswordProblem = "missing" | "short" | "long";

export const MIN_PASSWORD_CHARS = 8;
/** The server hashes with bcrypt, which keeps only the first 72 bytes. */
export const MAX_PASSWORD_BYTES = 72;

/** Validates a new password as typed or pasted (never trimmed: spaces are allowed). */
export function validatePassword(text: string): PasswordProblem | null {
  if (text === "") return "missing";
  if (Array.from(text).length < MIN_PASSWORD_CHARS) return "short";
  if (new TextEncoder().encode(text).length > MAX_PASSWORD_BYTES) return "long";
  return null;
}
