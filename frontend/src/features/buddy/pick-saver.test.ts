import { describe, expect, it, vi } from "vitest";
import { DEFAULT_LOOK, type BuddyLookData } from "@/rules/buddy-look";
import { createPickSaver } from "./pick-saver";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(save: (look: BuddyLookData) => Promise<unknown>) {
  const shown: BuddyLookData[] = [];
  const onFail = vi.fn();
  const saver = createPickSaver({ initial: DEFAULT_LOOK, save, onChange: (look) => shown.push(look), onFail });
  return { saver, shown, onFail };
}

describe("createPickSaver", () => {
  it("shows a pick at once and saves it", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { saver, shown, onFail } = setup(save);
    saver.pick({ skin: "lavendel" });
    expect(shown.at(-1)?.skin).toBe("lavendel");
    await flush();
    expect(save).toHaveBeenCalledWith({ ...DEFAULT_LOOK, skin: "lavendel" });
    expect(onFail).not.toHaveBeenCalled();
  });

  it("saves fast taps in order, building on each other, so the last tap is stored", async () => {
    const stored: BuddyLookData[] = [];
    const { saver } = setup(async (look) => {
      await new Promise((resolve) => setTimeout(resolve, look.skin === "lys" ? 10 : 0));
      stored.push(look);
    });
    saver.pick({ skin: "lys" });
    saver.pick({ hairColor: "blond" });
    saver.pick({ glasses: true });
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(stored.map((l) => l.skin)).toEqual(["lys", "lys", "lys"]);
    expect(stored.at(-1)).toEqual({ ...DEFAULT_LOOK, skin: "lys", hairColor: "blond", glasses: true });
  });

  it("puts the saved look back and says so when a save fails, and drops the picks queued behind it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const save = vi.fn().mockRejectedValueOnce(new Error("disk full")).mockResolvedValue(undefined);
    const { saver, shown, onFail } = setup(save);
    saver.pick({ skin: "gyllen" });
    saver.pick({ hairColor: "svart" });
    await flush();
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(shown.at(-1)).toEqual(DEFAULT_LOOK);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("keeps working after a failure: the next pick builds on the saved look", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const save = vi.fn().mockRejectedValueOnce(new Error("disk full")).mockResolvedValue(undefined);
    const { saver, shown } = setup(save);
    saver.pick({ skin: "gyllen" });
    await flush();
    saver.pick({ glasses: true });
    await flush();
    expect(save).toHaveBeenLastCalledWith({ ...DEFAULT_LOOK, glasses: true });
    expect(shown.at(-1)).toEqual({ ...DEFAULT_LOOK, glasses: true });
  });
});
