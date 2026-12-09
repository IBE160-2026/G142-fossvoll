"use client";

import { useSyncExternalStore } from "react";
import { ROOM_SCALE, ROOM_SCALE_SHORT, SHORT_VIEWPORT_MAX_HEIGHT } from "./room-layout";

const QUERY = `(max-height: ${SHORT_VIEWPORT_MAX_HEIGHT}px)`;

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const current = (): number => (window.matchMedia(QUERY).matches ? ROOM_SCALE_SHORT : ROOM_SCALE);
const server = (): number => ROOM_SCALE;

/** The room's art scale: 3×, or 2× while the viewport is under 480 px tall. */
export function useRoomScale(): number {
  return useSyncExternalStore(subscribe, current, server);
}
