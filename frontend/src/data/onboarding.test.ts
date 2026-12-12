import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "./db";
import { completeOnboardingInterim, goToStep, loadOnboarding, saveEmail } from "./onboarding";
import { listOutbox } from "./outbox";
import { ensureUserSettings, updateUserSettings } from "./user-settings";
import { withEmptyDb } from "./test-db";

withEmptyDb();

describe("onboarding state", () => {
  it("starts at Step 1, empty and not completed on a fresh install", async () => {
    await ensureUserSettings();
    expect(await loadOnboarding()).toEqual({
      step: 1,
      email: "",
      completed: false,
    });
    expect(await db.splits.count()).toBe(0);
  });

  it("saves the email and moves to Step 2 without touching the outbox", async () => {
    await ensureUserSettings();
    const before = (await listOutbox()).length;
    await saveEmail("john@example.no");
    expect(await loadOnboarding()).toEqual({
      step: 2,
      email: "john@example.no",
      completed: false,
    });
    expect(await listOutbox()).toHaveLength(before);
  });

  it("resumes at the stored step and clamps it to 1–6", async () => {
    await goToStep(4);
    expect((await loadOnboarding()).step).toBe(4);
    await goToStep(9);
    expect((await loadOnboarding()).step).toBe(6);
    await goToStep(0);
    expect((await loadOnboarding()).step).toBe(1);
  });

  it("counts an install with an active Split as completed", async () => {
    await ensureUserSettings();
    await updateUserSettings({ activeSplitId: "split-1" });
    expect((await loadOnboarding()).completed).toBe(true);
  });

  it("the interim finish seeds the plan once and marks onboarding completed", async () => {
    await ensureUserSettings();
    await completeOnboardingInterim();
    await completeOnboardingInterim();
    expect((await loadOnboarding()).completed).toBe(true);
    expect(await db.splits.count()).toBe(1);
    expect(await db.events.where("type").equals("SplitChosen").count()).toBe(1);
  });
});
