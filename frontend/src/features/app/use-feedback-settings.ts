import { useSyncExternalStore } from "react";
import { useDeviceSetting } from "@/data/device-settings";
import { resolveAnimations, type JoystickSide } from "@/rules/device-feedback";
import { vibrationSupported } from "./feedback";

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeSystem = (onChange: () => void) => {
  const media = window.matchMedia(REDUCED);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/** Whether the system asks for reduced motion (false on the server). */
export function useSystemReducedMotion(): boolean {
  return useSyncExternalStore(subscribeSystem, () => window.matchMedia(REDUCED).matches, () => false);
}

/** Whether this browser can vibrate; false until the client has mounted, so the row appears after hydration. */
export function useVibrationSupported(): boolean {
  return useSyncExternalStore(() => () => {}, vibrationSupported, () => false);
}

/** Lyd; `undefined` while loading, På by default. */
export function useSoundOn(): boolean | undefined {
  const stored = useDeviceSetting("sound");
  return stored === undefined ? undefined : (stored ?? true);
}

/** Vibrasjon; `undefined` while loading, På by default. */
export function useVibrationOn(): boolean | undefined {
  const stored = useDeviceSetting("vibration");
  return stored === undefined ? undefined : (stored ?? true);
}

/** Animasjoner; `undefined` while loading; until picked it follows the system's reduced-motion setting. */
export function useAnimationsOn(): boolean | undefined {
  const stored = useDeviceSetting("animations");
  const system = useSystemReducedMotion();
  return stored === undefined ? undefined : resolveAnimations(stored, system);
}

/** Styrespak; Venstre by default. */
export function useJoystickSide(): JoystickSide {
  return useDeviceSetting("joystickSide") === "right" ? "right" : "left";
}
