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

/** `navigator.vibrate` patterns in ms: a light tap for a logged Set, a double tap for the finish. Nothing else vibrates. */
export const VIBRATION: Readonly<Partial<Record<Cue, readonly number[]>>> = {
  set: [20],
  finish: [30, 60, 30],
};

/** Animasjoner: the User's pick wins; with none, animations run unless the system asks for reduced motion. */
export function resolveAnimations(stored: boolean | null | undefined, systemReducedMotion: boolean): boolean {
  return typeof stored === "boolean" ? stored : !systemReducedMotion;
}

export type JoystickSide = "left" | "right";

/** How much of the room view's width a hold may start the Joystick in, from the chosen side. */
export const JOYSTICK_ZONE = 0.6;

/**
 * Whether a press at `x` (px from the room view's left edge, in a view `width` wide) may start
 * the floating Joystick: the chosen side's 60 %, so the middle fifth works for both thumbs.
 */
export function inJoystickZone(x: number, width: number, side: JoystickSide): boolean {
  if (width <= 0) return true;
  return side === "left" ? x <= width * JOYSTICK_ZONE : x >= width * (1 - JOYSTICK_ZONE);
}
