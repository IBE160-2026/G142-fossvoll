import { describe, expect, it } from "vitest";
import type { AccountState } from "@/data/account";
import { hjemSpeechKind, mayBeReplacedByEmote, type HjemSpeechInput } from "./speech";

const base: HjemSpeechInput = {
  zeroSet: false,
  inviteState: "hidden",
  account: { state: "none" },
  online: true,
  hasPlan: true,
};
const kind = (over: Partial<HjemSpeechInput>) => hjemSpeechKind({ ...base, ...over });
const account = (over: Partial<Extract<AccountState, { state: "account" }>> = {}): AccountState => ({
  state: "account",
  email: "a@b.no",
  expired: false,
  dismissed: false,
  ...over,
});

describe("hjemSpeechKind", () => {
  it("greets once the plan is read, and says nothing before", () => {
    expect(kind({})).toBe("greeting");
    expect(kind({ hasPlan: false })).toBe("none");
  });

  it("a zero-Set finish comes first, ahead of everything", () => {
    expect(kind({ zeroSet: true, inviteState: "show", account: { state: "pending", email: "a@b.no" } })).toBe("zero-set");
  });

  it("the install invitation comes before the account questions", () => {
    expect(kind({ inviteState: "show", account: { state: "pending", email: "a@b.no" } })).toBe("install-invite");
  });

  it("nothing but a zero-Set line or the invitation speaks while the invitation is still unknown", () => {
    expect(kind({ inviteState: "loading", account: { state: "pending", email: "a@b.no" } })).toBe("none");
  });

  it("a pending account asks for the password only when online", () => {
    const pending: AccountState = { state: "pending", email: "a@b.no" };
    expect(kind({ account: pending })).toBe("pending-account");
    expect(kind({ account: pending, online: false })).toBe("greeting");
  });

  it("an expired login asks until it is dismissed, and only when online", () => {
    expect(kind({ account: account({ expired: true }) })).toBe("expired-login");
    expect(kind({ account: account({ expired: true, dismissed: true }) })).toBe("greeting");
    expect(kind({ account: account({ expired: true }), online: false })).toBe("greeting");
    expect(kind({ account: account() })).toBe("greeting");
  });

  it("signed-out and no-account phones greet", () => {
    expect(kind({ account: { state: "signed-out", email: "a@b.no" } })).toBe("greeting");
    expect(kind({ account: { state: "loading" } })).toBe("greeting");
  });
});

describe("mayBeReplacedByEmote", () => {
  it("only a greeting or silence", () => {
    expect(["greeting", "none"].every((k) => mayBeReplacedByEmote(k as never))).toBe(true);
    expect(["zero-set", "install-invite", "pending-account", "expired-login"].some((k) => mayBeReplacedByEmote(k as never))).toBe(false);
  });
});
