/** Why an email cannot be used, or `null` when it can. */
export type EmailProblem = "missing" | "invalid";

/** A deliberately plain check: something, "@", a dotted domain, no spaces. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/** Trims a typed or pasted email (paste often brings spaces along). */
export function cleanEmail(text: string): string {
  return text.trim();
}

/** Validates an email the User typed or pasted; the server is the final judge (Epic 6). */
export function validateEmail(text: string): EmailProblem | null {
  const email = cleanEmail(text);
  if (email === "") return "missing";
  return EMAIL_SHAPE.test(email) ? null : "invalid";
}
