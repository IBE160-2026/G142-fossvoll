import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A window with a counting AudioContext and a recording `navigator.vibrate`, in the node test environment. */
function setup() {
  const listeners = new Map<string, Set<() => void>>();
  const oscillators: number[] = [];
  const vibrations: number[][] = [];
  class FakeContext {
    state = "running";
    currentTime = 0;
    destination = {};
    resume = () => Promise.resolve();
    createGain() {
      const param = { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, value: 0 };
      return { gain: param, connect: (next: unknown) => next };
    }
    createOscillator() {
      oscillators.push(1);
      return { frequency: { value: 0 }, type: "", connect: (next: unknown) => next, start: () => {}, stop: () => {} };
    }
  }
  vi.stubGlobal("window", {
    AudioContext: FakeContext,
    addEventListener: (name: string, fn: () => void) => {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name)!.add(fn);
    },
    removeEventListener: (name: string, fn: () => void) => listeners.get(name)?.delete(fn),
  });
  vi.stubGlobal("navigator", { vibrate: (p: number[]) => vibrations.push(p) });
  const tap = () => [...(listeners.get("pointerdown") ?? [])].forEach((fn) => fn());
  return { oscillators, vibrations, tap };
}

describe("feedback", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("plays no sound before the first tap, then the cue's notes", async () => {
    const env = setup();
    const { armFirstTap, playCue } = await import("./feedback");
    armFirstTap();
    playCue("set");
    expect(env.oscillators).toHaveLength(0);
    env.tap();
    playCue("set");
    expect(env.oscillators).toHaveLength(1);
    playCue("finish");
    expect(env.oscillators).toHaveLength(5);
  });

  it("plays nothing with Lyd Av, but still vibrates", async () => {
    const env = setup();
    const { armFirstTap, configureFeedback, cue } = await import("./feedback");
    armFirstTap();
    env.tap();
    configureFeedback({ sound: false });
    cue("set");
    expect(env.oscillators).toHaveLength(0);
    expect(env.vibrations).toEqual([[60]]);
  });

  it("vibrates a light tap for a Set and a double tap for the finish, never for the XP pop or nudge", async () => {
    const env = setup();
    const { cue } = await import("./feedback");
    cue("set");
    cue("xp");
    cue("nudge");
    cue("finish");
    expect(env.vibrations).toEqual([[60], [100, 70, 100]]);
  });

  it("does not vibrate with Vibrasjon Av or without the API", async () => {
    const env = setup();
    const { configureFeedback, vibrateCue, vibrationSupported } = await import("./feedback");
    configureFeedback({ vibration: false });
    vibrateCue("set");
    expect(env.vibrations).toEqual([]);
    vi.stubGlobal("navigator", {});
    expect(vibrationSupported()).toBe(false);
  });
});
