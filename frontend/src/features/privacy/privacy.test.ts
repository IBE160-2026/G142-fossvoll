import { describe, expect, it } from "vitest";
import { arrivedFromApp, markArrivedFromApp } from "./arrival";
import { emailDraft, setEmailDraft } from "./email-draft";

describe("the e-mail draft", () => {
  it("is empty at first, keeps what is typed and can be cleared", () => {
    expect(emailDraft()).toBe("");
    setEmailDraft("john@example.no");
    expect(emailDraft()).toBe("john@example.no");
    setEmailDraft("");
    expect(emailDraft()).toBe("");
  });
});

describe("arrival", () => {
  it("is not from the app until a link in the app says so", () => {
    expect(arrivedFromApp()).toBe(false);
    markArrivedFromApp();
    expect(arrivedFromApp()).toBe(true);
  });
});
