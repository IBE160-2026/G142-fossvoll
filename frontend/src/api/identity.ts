import { postJson } from "./client";

export interface RegisterResult {
  token: string;
  user: { id: string; email: string };
}

/** Creates the account; throws `ApiError` (`email_taken`, `validation_error`, `network` …). */
export function register(email: string, password: string): Promise<RegisterResult> {
  return postJson<RegisterResult>("/api/identity/register", { email, password });
}
