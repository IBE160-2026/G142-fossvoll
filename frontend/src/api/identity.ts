import { postJson } from "./client";

export interface RegisterResult {
  token: string;
  user: { id: string; email: string };
}

/** Creates the account; throws `ApiError` (`email_taken`, `validation_error`, `network` …). */
export function register(email: string, password: string): Promise<RegisterResult> {
  return postJson<RegisterResult>("/api/identity/register", { email, password });
}

/** Signs in; throws `ApiError` (`invalid_credentials`, `network` …). Same answer as `register`. */
export function login(email: string, password: string): Promise<RegisterResult> {
  return postJson<RegisterResult>("/api/identity/login", { email, password });
}

/** Asks for a password reset link. The answer is the same whether or not the email has an account. */
export function forgotPassword(email: string): Promise<{ status: string }> {
  return postJson("/api/identity/forgot", { email });
}

/** Resolves when the link still works; throws `ApiError` (`reset_link_invalid` …) otherwise. */
export function checkResetToken(token: string): Promise<{ status: string }> {
  return postJson("/api/identity/reset/check", { token });
}

/** Sets the new password; throws `ApiError` (`reset_link_invalid`, `validation_error` …). */
export function resetPassword(token: string, password: string): Promise<{ status: string }> {
  return postJson("/api/identity/reset", { token, password });
}
