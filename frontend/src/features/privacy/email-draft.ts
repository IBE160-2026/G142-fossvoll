/**
 * The e-mail typed in onboarding Step 1, kept in memory so a visit to the privacy note and back
 * leaves it as it was. Not stored: saving it would make a pending account the User did not ask
 * for. Client-side navigation keeps the module alive; a reload clears it. The password is never
 * kept.
 */
let draft = "";

export function emailDraft(): string {
  return draft;
}

export function setEmailDraft(value: string): void {
  draft = value;
}
