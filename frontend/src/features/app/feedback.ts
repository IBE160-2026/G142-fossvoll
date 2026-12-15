import { CUES, VIBRATION, type Cue } from "@/rules/device-feedback";

/**
 * Sound and vibration for the cues in UX-DR40, plus the reduced-motion check. Module state, so
 * a handler can call `cue("set")` without a hook; `DeviceFeedback` keeps the switches current.
 * Sounds are synthesised with Web Audio (no files). Nothing here ever throws or waits.
 */

const state: { sound: boolean; vibration: boolean; tapped: boolean; context: AudioContext | null } = {
  sound: true,
  vibration: true,
  tapped: false,
  context: null,
};

/** Every note is scaled by this, so the cues stay quiet. */
const MASTER_GAIN = 0.12;

export function configureFeedback(next: { sound?: boolean; vibration?: boolean }): void {
  if (next.sound !== undefined) state.sound = next.sound;
  if (next.vibration !== undefined) state.vibration = next.vibration;
}

/** Whether this browser can vibrate (a phone, not a desktop). */
export function vibrationSupported(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

/** The audio context, made on first use (inside the first tap, so autoplay rules allow it). */
function audio(): AudioContext | null {
  if (state.context) return state.context;
  try {
    const Context =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    state.context = new Context();
  } catch {
    return null;
  }
  return state.context;
}

/**
 * The first tap, press or key of this visit: from here on sound may play. The audio context is
 * made and resumed inside the gesture (iOS only unlocks it on a touch end or click), and the
 * listeners stay until it runs. Returns the clean-up.
 */
export function armFirstTap(): () => void {
  if (state.tapped && state.context?.state === "running") return () => {};
  const events = ["pointerdown", "keydown", "touchstart", "touchend", "click"] as const;
  const stop = () => events.forEach((name) => window.removeEventListener(name, onTap, true));
  function onTap() {
    state.tapped = true;
    if (!state.sound) return stop();
    const context = audio();
    if (!context) return stop();
    if (context.state === "running") return stop();
    void context
      .resume()
      .then(() => context.state === "running" && stop())
      .catch(() => {});
  }
  events.forEach((name) => window.addEventListener(name, onTap, true));
  return stop;
}

/** Plays a cue's sound: only after a first tap and with Lyd På. */
export function playCue(name: Cue): void {
  if (!state.sound || !state.tapped) return;
  const context = audio();
  if (!context) return;
  try {
    if (context.state === "suspended") void context.resume().catch(() => {});
    const start = context.currentTime + 0.01;
    for (const note of CUES[name]) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = note.wave;
      osc.frequency.value = note.hz;
      const from = start + note.at;
      const peak = note.gain * MASTER_GAIN;
      gain.gain.setValueAtTime(0.0001, from);
      gain.gain.exponentialRampToValueAtTime(peak, from + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, from + note.length);
      osc.connect(gain).connect(context.destination);
      osc.start(from);
      osc.stop(from + note.length + 0.02);
    }
  } catch {
    // No sound is never an error: every cue also has visible text.
  }
}

/** Vibrates for a cue (a light tap or a double tap), with Vibrasjon På where the browser can. */
export function vibrateCue(name: Cue): void {
  const pattern = VIBRATION[name];
  if (!pattern || !state.vibration || !vibrationSupported()) return;
  try {
    navigator.vibrate([...pattern]);
  } catch {
    // Ignored: some browsers refuse without a recent tap.
  }
}

/** Sound and vibration for one moment. Fire and forget: never delays the caller. */
export function cue(name: Cue): void {
  playCue(name);
  vibrateCue(name);
}

/**
 * Whether motion is reduced right now: Animasjoner Av (`html[data-motion=reduced]`), or, until
 * the User has picked, the system's `prefers-reduced-motion`. For handlers and effects.
 */
export function reducedMotion(): boolean {
  const set = document.documentElement.dataset.motion;
  if (set === "reduced") return true;
  if (set === "full") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
