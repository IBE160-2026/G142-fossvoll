import { describe, expect, it } from "vitest";
import { finishFeedbackCategory, sessionMinutes } from "./finish";

describe("finishFeedbackCategory", () => {
  it("no answer (or Hopp over) gives the skip line", () => {
    expect(finishFeedbackCategory()).toBe("finish-skip");
  });

  it("the feeling picks the line", () => {
    expect(finishFeedbackCategory("lett")).toBe("finish-lett");
    expect(finishFeedbackCategory("passe", "hoy")).toBe("finish-passe");
    expect(finishFeedbackCategory("tung", "grei")).toBe("finish-tung");
  });

  it("a Lav energy answer wins, also alone", () => {
    expect(finishFeedbackCategory("passe", "lav")).toBe("finish-lav");
    expect(finishFeedbackCategory(undefined, "lav")).toBe("finish-lav");
  });

  it("an energy answer other than Lav alone gives the skip line", () => {
    expect(finishFeedbackCategory(undefined, "hoy")).toBe("finish-skip");
    expect(finishFeedbackCategory(undefined, "grei")).toBe("finish-skip");
  });
});

describe("sessionMinutes", () => {
  it("is whole minutes, rounded down", () => {
    expect(sessionMinutes("2026-12-11T10:00:00.000Z", "2026-12-11T10:47:59.000Z")).toBe(47);
  });

  it("is at least 1", () => {
    expect(sessionMinutes("2026-12-11T10:00:00.000Z", "2026-12-11T10:00:05.000Z")).toBe(1);
    expect(sessionMinutes("2026-12-11T10:00:00.000Z", "2026-12-11T10:00:00.000Z")).toBe(1);
  });
});
