import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { DEFAULT_LOOK } from "@/rules/buddy-look";
import { EMPTY_ANSWERS } from "@/rules/goals";
import { db } from "./db";
import {
  chooseSplit,
  completeOnboarding,
  goToStep,
  loadOnboarding,
  saveBuddyStep,
  saveEmail,
  saveEquipmentDraft,
  saveEquipmentStep,
  saveRealityDraft,
  finishRealityStep,
  saveGoalsDraft,
  saveGoalsStep,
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
      goals: EMPTY_ANSWERS,
      equipment: [],
      reality: {},
      weeklyGoal: null,
      plan: null,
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
      goals: EMPTY_ANSWERS,
      equipment: [],
      reality: {},
      weeklyGoal: null,
      plan: null,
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

  it("counts an install with an active Split and no stored step as completed", async () => {
    await ensureUserSettings();
    await updateUserSettings({ activeSplitId: "split-1" });
    expect((await loadOnboarding()).completed).toBe(true);
  });

  it("a chosen Split with a stored step is not completed (Step 6 resumes), and carries the plan", async () => {
    await ensureUserSettings();
    await goToStep(6);
    await chooseSplit({
      templateId: "split.push-pull-legs",
      workouts: [{ templateId: "workout.push", exercises: [{ exerciseId: "exercise.bench-press-barbell", plannedSets: 3 }] }],
    });
    const state = await loadOnboarding();
    expect(state).toMatchObject({ step: 6, completed: false });
    expect(state.plan?.workouts).toHaveLength(1);
    expect(await db.splits.count()).toBe(1);
    expect(await db.events.where("type").equals("SplitChosen").count()).toBe(1);
  });

  it("completing marks onboarding completed and writes no plan by itself", async () => {
    await ensureUserSettings();
    await goToStep(6);
    await completeOnboarding();
    expect((await loadOnboarding()).completed).toBe(true);
    expect(await db.splits.count()).toBe(0);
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

describe("Step 3 goals", () => {
  const answers = { experience: "helt-ny", objective: "bygge-muskler", focus: ["bein", "rygg"], weeklyGoal: 3 } as const;
  const complete = () => ({ ...answers, focus: [...answers.focus] });

  it("keeps a draft and restores it", async () => {
    await saveGoalsDraft({ experience: "litt", focus: ["mage"] });
    expect((await loadOnboarding()).goals).toEqual({ experience: "litt", focus: ["mage"] });
    expect(await listOutbox()).toHaveLength(0);
  });

  it("NESTE writes one GoalChange with an outbox entry and moves to Step 4", async () => {
    await goToStep(3);
    await saveGoalsDraft(complete());
    await saveGoalsStep(complete());
    const state = await loadOnboarding();
    expect(state.step).toBe(4);
    expect(state.goals).toEqual(complete());
    expect(await db.deviceSettings.get("goalsDraft")).toBeUndefined();
    expect(await db.events.where("type").equals("GoalChange").count()).toBe(1);
    expect((await listOutbox()).map((e) => e.type)).toEqual(["GoalChange"]);
  });

  it("the draft wins over the latest GoalChange; without a draft the GoalChange prefills", async () => {
    await saveGoalsStep(complete());
    await saveGoalsDraft({ ...complete(), weeklyGoal: 5 });
    expect((await loadOnboarding()).goals.weeklyGoal).toBe(5);
  });

  it("NESTE again appends another GoalChange", async () => {
    await saveGoalsStep(complete());
    await saveGoalsStep({ ...complete(), weeklyGoal: 4 });
    expect(await db.events.where("type").equals("GoalChange").count()).toBe(2);
  });

  it("a failure inside the write rolls everything back", async () => {
    await goToStep(3);
    await saveGoalsDraft(complete());
    const original = db.deviceSettings.delete.bind(db.deviceSettings);
    db.deviceSettings.delete = (() => Promise.reject(new Error("boom"))) as unknown as typeof db.deviceSettings.delete;
    try {
      await expect(saveGoalsStep(complete())).rejects.toThrow();
    } finally {
      db.deviceSettings.delete = original;
    }
    expect(await db.events.count()).toBe(0);
    expect(await listOutbox()).toHaveLength(0);
    expect((await loadOnboarding()).step).toBe(3);
    expect(await db.deviceSettings.get("goalsDraft")).toBeDefined();
  });

  it("incomplete answers write nothing and stay on the step", async () => {
    await goToStep(3);
    await expect(saveGoalsStep({ experience: "litt", focus: [] })).rejects.toThrow();
    expect(await db.events.count()).toBe(0);
    expect((await loadOnboarding()).step).toBe(3);
  });
});

describe("Step 4 equipment", () => {
  const goals = { experience: "helt-ny", objective: "bygge-muskler", focus: ["bein"], weeklyGoal: 3 } as const;
  const BENCH = "equipment.barbell-bench";
  const RACK = "equipment.squat-rack";
  const start = async () => {
    await saveGoalsStep({ ...goals, focus: [...goals.focus] });
  };

  it("starts with nothing ticked", async () => {
    await start();
    expect((await loadOnboarding()).equipment).toEqual([]);
  });

  it("NESTE writes one GoalChange with the ticks and an outbox entry, drops the draft, moves to Step 5", async () => {
    await start();
    await saveEquipmentDraft([RACK, BENCH, "equipment.nope"]);
    expect((await loadOnboarding()).equipment).toEqual([BENCH, RACK]);
    await saveEquipmentStep([RACK, BENCH]);
    const state = await loadOnboarding();
    expect(state.step).toBe(5);
    expect(state.equipment).toEqual([BENCH, RACK]);
    expect(await db.deviceSettings.get("equipmentDraft")).toBeUndefined();
    expect(await db.events.where("type").equals("GoalChange").count()).toBe(2);
    expect(await listOutbox()).toHaveLength(2);
  });

  it("skipping with no prior equipment writes nothing and moves to Step 5", async () => {
    await start();
    await saveEquipmentStep([]);
    expect((await loadOnboarding()).step).toBe(5);
    expect(await db.events.count()).toBe(1);
  });

  it("a failure inside the write rolls everything back", async () => {
    await start();
    await goToStep(4);
    await saveEquipmentDraft([BENCH]);
    const original = db.deviceSettings.delete.bind(db.deviceSettings);
    db.deviceSettings.delete = (() => Promise.reject(new Error("boom"))) as unknown as typeof db.deviceSettings.delete;
    try {
      await expect(saveEquipmentStep([BENCH])).rejects.toThrow();
    } finally {
      db.deviceSettings.delete = original;
    }
    expect(await db.events.count()).toBe(1);
    expect((await loadOnboarding()).step).toBe(4);
    expect(await db.deviceSettings.get("equipmentDraft")).toBeDefined();
  });
});

describe("Step 5 reality check", () => {
  const goals = { experience: "helt-ny", objective: "bygge-muskler", focus: ["bein"], weeklyGoal: 5 } as const;
  const start = async () => {
    await saveGoalsStep({ ...goals, focus: [...goals.focus] });
    await goToStep(5);
  };

  it("keeps the answers as a normalized draft and reports the latest Weekly Goal", async () => {
    await start();
    await saveRealityDraft({ "travle-helger": true, barn: true, jobb: false });
    const state = await loadOnboarding();
    expect(state.reality).toEqual({ "travle-helger": true, barn: true, jobb: false });
    expect(state.weeklyGoal).toBe(5);
    expect(await db.outbox.count()).toBe(1);
  });

  it("accepting writes a lower GoalChange with an outbox entry and moves to Step 6, keeping the draft", async () => {
    await start();
    await saveRealityDraft({ "travle-helger": true, barn: true });
    await finishRealityStep(4);
    const state = await loadOnboarding();
    expect(state.step).toBe(6);
    expect(state.weeklyGoal).toBe(4);
    expect(state.reality).toEqual({ "travle-helger": true, barn: true });
    expect(await db.events.where("type").equals("GoalChange").count()).toBe(2);
    expect(await listOutbox()).toHaveLength(2);
  });

  it("keeping writes nothing and moves to Step 6", async () => {
    await start();
    await finishRealityStep();
    expect((await loadOnboarding()).step).toBe(6);
    expect(await db.events.count()).toBe(1);
  });

  it("a failed write stays on the step and writes nothing", async () => {
    await start();
    await expect(finishRealityStep(0)).rejects.toThrow();
    expect((await loadOnboarding()).step).toBe(5);
    expect(await db.events.count()).toBe(1);
  });
});
