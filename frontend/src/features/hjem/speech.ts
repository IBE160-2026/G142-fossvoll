import type { AccountState } from "@/data/account";

/**
 * What Buddy's Speech box on Hjem is about, first match wins:
 * - `zero-set`: a Session finished with no Set;
 * - `install-invite`: the iPhone Home Screen invitation;
 * - `pending-account`: an account made offline, online now, asks for the password;
 * - `expired-login`: the login ran out, asks to sign in again (until "Ikke nå");
 * - `weekly-ask`: after the first finished Session with a Set, Buddy asks once about the Monday greeting;
 * - `greeting`: the milestone, first-week or Mood line once the plan is read;
 * - `none`: nothing to say yet.
 */
export type HjemSpeechKind = "zero-set" | "install-invite" | "pending-account" | "expired-login" | "weekly-ask" | "greeting" | "none";

export interface HjemSpeechInput {
  zeroSet: boolean;
  /** `show` while the invitation shows, `hidden` once it is known there is none. */
  inviteState: string;
  account: AccountState;
  online: boolean;
  hasPlan: boolean;
  /** The question is due: first finished Session with a Set, not answered, and this device can take push. */
  weeklyAsk: boolean;
}

export function hjemSpeechKind({ zeroSet, inviteState, account, online, hasPlan, weeklyAsk }: HjemSpeechInput): HjemSpeechKind {
  if (zeroSet) return "zero-set";
  if (inviteState === "show") return "install-invite";
  if (inviteState !== "hidden") return "none";
  if (account.state === "pending" && online) return "pending-account";
  if (account.state === "account" && account.expired && !account.dismissed && online) return "expired-login";
  if (hasPlan && weeklyAsk) return "weekly-ask";
  return hasPlan ? "greeting" : "none";
}

/** A line spoken after a tap (an Emote) may replace the greeting, never a question or a notice. */
export const mayBeReplacedByEmote = (kind: HjemSpeechKind): boolean => kind === "greeting" || kind === "none";
