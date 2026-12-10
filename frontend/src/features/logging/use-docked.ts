"use client";

import { useSyncExternalStore } from "react";
import { SHORT_VIEWPORT_MAX_HEIGHT } from "@/features/rom/room-layout";

/** Desktop (≥ 1024 px wide) or a short viewport (< 480 px tall, e.g. a landscape phone). */
const QUERY = `(min-width: 1024px), (max-height: ${SHORT_VIEWPORT_MAX_HEIGHT}px)`;

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const current = (): boolean => window.matchMedia(QUERY).matches;
const server = (): boolean => false;

/**
 * Whether the Logging sheet docks as a 360 px right panel beside the room (desktop and
 * short viewports) instead of sitting under it.
 */
export function useDocked(): boolean {
  return useSyncExternalStore(subscribe, current, server);
}
