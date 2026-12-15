/**
 * Device feedback rules (Story 7.4): which sound and vibration each moment makes, whether
 * animations run, and where the Joystick may start. Pure; the Web Audio and vibration calls
 * live in `features/app/feedback.ts`.
 */

/** The moments that make a sound or a vibration (UX-DR40). Zero-Set finishes and button presses make none. */
export type Cue = "set" | "xp" | "finish" | "nudge";

export interface Note {
  /** Seconds after the cue starts. */
  at: number;
  /** Seconds the note lasts. */
  length: number;
  hz: number;
  wave: OscillatorType;
  /** Peak gain, 0–1 (the master gain keeps the whole app quiet). */
  gain: number;
}

/** Short pixel-style notes; all stay well under a second so they never run into the next tap. */
export const CUES: Readonly<Record<Cue, readonly Note[]>> = {
  // A short pip.
  set: [{ at: 0, length: 0.07, hz: 880, wave: "square", gain: 0.5 }],
  // A coin blip: a note, then a higher one. Starts just after the pip.
  xp: [
    { at: 0.12, length: 0.07, hz: 988, wave: "square", gain: 0.4 },
    { at: 0.19, length: 0.16, hz: 1319, wave: "square", gain: 0.4 },
  ],
  // One cheer jingle: a rising arpeggio ending on a held note.
  finish: [
    { at: 0, length: 0.12, hz: 523, wave: "square", gain: 0.45 },
    { at: 0.12, length: 0.12, hz: 659, wave: "square", gain: 0.45 },
    { at: 0.24, length: 0.12, hz: 784, wave: "square", gain: 0.45 },
    { at: 0.36, length: 0.4, hz: 1047, wave: "square", gain: 0.45 },
  ],
  // A soft chime: two sine notes.
  nudge: [
    { at: 0, length: 0.25, hz: 1175, wave: "sine", gain: 0.5 },
    { at: 0.14, length: 0.4, hz: 1568, wave: "sine", gain: 0.4 },
  ],
};

/**
 * `navigator.vibrate` patterns in ms (on, off, on, ...): a firm tap for a logged Set, a double
 * tap for the finish. Nothing else vibrates. 20 ms was too faint to feel in a phone test.
 */
export const VIBRATION: Readonly<Partial<Record<Cue, readonly number[]>>> = {
  set: [60],
  finish: [100, 70, 100],
};

/** Ms between ticks of one stretch on an iPhone, whose haptic engine cannot vary its strength. */
const TICK_GAP_MS = 30;

/**
 * iPhone has no Vibration API; the hidden switch gives one fixed tick. A longer "on" stretch
 * becomes a burst of up to three ticks 30 ms apart, so a firmer cue also feels firmer.
 * Returns when each tick fires, in ms from the start.
 */
export function hapticTickTimes(pattern: readonly number[]): number[] {
  const times: number[] = [];
  let at = 0;
  pattern.forEach((ms, i) => {
    if (i % 2 === 0) {
      const ticks = Math.min(3, Math.max(1, Math.round(ms / TICK_GAP_MS)));
      for (let k = 0; k < ticks; k += 1) times.push(at + k * TICK_GAP_MS);
    }
    at += ms;
  });
  return times;
}

/** Animasjoner: the User's pick wins; with none, animations run unless the system asks for reduced motion. */
export function resolveAnimations(stored: boolean | null | undefined, systemReducedMotion: boolean): boolean {
  return typeof stored === "boolean" ? stored : !systemReducedMotion;
}
