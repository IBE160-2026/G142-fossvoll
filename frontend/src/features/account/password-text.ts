import ui from "@content/ui.nb.json";
import type { PasswordProblem } from "@/rules/password";

/** The line under a new-password field for each reason it cannot be used. */
export const PASSWORD_PROBLEM_TEXT: Record<PasswordProblem, string> = {
  missing: ui["onboarding.account.password.missing"],
  short: ui["onboarding.account.password.short"],
  long: ui["onboarding.account.password.long"],
};
