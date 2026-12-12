import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { DEFAULT_LOOK } from "@/rules/buddy-look";
import { db } from "./db";
import {
  completeOnboardingInterim,
  goToStep,
  loadOnboarding,
  saveBuddyStep,
  saveEmail,
  saveLookDraft,
  saveNameDraft,
} from "./onboarding";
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
      look: DEFAULT_LOOK,
      name: "",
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
      look: DEFAULT_LOOK,
      name: "",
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

describe("Step 2 Møt Buddy", () => {
  const picked = { ...DEFAULT_LOOK, skin: "lavendel", hairShape: "bob", glasses: true } as const;

  it("keeps the picks as a draft on this device: no outbox entry, restored on load", async () => {
    await ensureUserSettings();
    const before = (await listOutbox()).length;
    await saveLookDraft(picked);
    await saveNameDraft("Jo");
    expect(await loadOnboarding()).toMatchObject({ look: picked, name: "Jo" });
    expect(await listOutbox()).toHaveLength(before);
    expect(await db.buddyLook.count()).toBe(0);
  });

  it("NESTE writes the look and the name, each with an outbox entry, and moves to Step 3", async () => {
    await ensureUserSettings();
    await goToStep(2);
    await saveBuddyStep(picked, "  John ");
    expect((await db.buddyLook.get("buddy-look"))?.skin).toBe("lavendel");
    expect((await db.userSettings.get("user-settings"))?.name).toBe("John");
    const types = (await listOutbox()).map((e) => e.type);
    expect(types).toEqual(["UserSettings", "BuddyLook", "UserSettings"]);
    expect((await loadOnboarding()).step).toBe(3);
  });

  it("untouched NESTE saves the default look; an empty name writes no name", async () => {
    await ensureUserSettings();
    await saveBuddyStep(DEFAULT_LOOK, "   ");
    expect(await db.buddyLook.get("buddy-look")).toMatchObject(DEFAULT_LOOK);
    expect((await db.userSettings.get("user-settings"))?.name).toBeUndefined();
    expect((await listOutbox()).map((e) => e.type)).toEqual(["UserSettings", "BuddyLook"]);
  });

  it("the saved look and name come back when there is no draft", async () => {
    await ensureUserSettings();
    await saveBuddyStep(picked, "John");
    await db.deviceSettings.clear();
    expect(await loadOnboarding()).toMatchObject({ look: picked, name: "John" });
  });

  it("a repeated NESTE with the same answers adds nothing to the outbox", async () => {
    await ensureUserSettings();
    await saveBuddyStep(picked, "John");
    const count = (await listOutbox()).length;
    await saveBuddyStep(picked, "John");
    expect(await listOutbox()).toHaveLength(count);
  });
});
