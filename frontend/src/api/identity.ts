import { deleteJson, getJson, postJson } from "./client";
import type { PulledRecord } from "./sync";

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

/** The download (Story 8.3): the account and every record the server holds, in the sync envelope. */
export interface ExportFile {
  format: string;
  version: number;
  exportedAt: string;
  account: { email: string; createdAt: string };
  records: PulledRecord[];
}

/** Everything the server holds about the signed-in User; throws `ApiError` (`unauthorized`, `too_many_requests` …). */
export function exportData(token: string): Promise<ExportFile> {
  return getJson<ExportFile>("/api/identity/export", token);
}

/**
 * Deletes the signed-in account and everything the server holds (Story 8.4). Throws `ApiError`:
 * `invalid_credentials` (wrong password, nothing deleted), `unauthorized` (the login has run
 * out), `too_many_requests`, `network` …
 */
export function deleteAccount(token: string, password: string): Promise<void> {
  return deleteJson("/api/identity/account", { password }, token);
}
