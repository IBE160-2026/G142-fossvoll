"use client";

import { useSyncExternalStore } from "react";

/** A touch screen (any coarse pointer) under the 1024 px desktop breakpoint. */
const QUERY = "(any-pointer: coarse) and (max-width: 1023.98px)";

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const current = (): boolean => window.matchMedia(QUERY).matches;
const server = (): boolean => false;

/**
 * Whether the device has a coarse (touch) pointer and the viewport is under 1024 px wide:
 * where the Gym Room shows its Joystick. Mouse-only devices and desktops get click-to-walk.
 */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribe, current, server);
}
