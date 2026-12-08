"use client";

import { useEffect, useRef } from "react";
import { cx } from "./cx";

/** Shortest time a toast stays on screen. */
export const TOAST_MIN_MS = 5000;

interface ToastProps {
  message: string;
  onDismiss: () => void;
  /** Never below 5 s. */
  durationMs?: number;
  className?: string;
}

/**
 * Small mint box, visual only: the matching status message carries the announcement.
 * Stays at least 5 s and pauses while hovered or focused. Mount it to show it.
 */
export function Toast({ message, onDismiss, durationMs = TOAST_MIN_MS, className }: ToastProps) {
  const remaining = useRef(Math.max(durationMs, TOAST_MIN_MS));
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hovered = useRef(false);
  const focused = useRef(false);
  const dismiss = useRef(onDismiss);

  useEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);

  const start = () => {
    clearTimeout(timer.current);
    startedAt.current = Date.now();
    timer.current = setTimeout(() => dismiss.current(), remaining.current);
  };
  const pause = () => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
  };
  const resumeIfIdle = () => {
    if (!hovered.current && !focused.current) start();
  };

  useEffect(() => {
    start();
    return () => clearTimeout(timer.current);
    // Start once per mount; a new toast is a new mount.
  }, []);

  return (
    <div
      // Focusable so a keyboard user can hold it open; not a live region.
      tabIndex={0}
      className={cx(
        "toast px-box px-outline px-drop type-body flex min-h-hit-min items-center px-4 py-2",
        className,
      )}
      onPointerEnter={() => {
        hovered.current = true;
        pause();
      }}
      onPointerLeave={() => {
        hovered.current = false;
        resumeIfIdle();
      }}
      onFocus={() => {
        focused.current = true;
        pause();
      }}
      onBlur={() => {
        focused.current = false;
        resumeIfIdle();
      }}
    >
      {message}
    </div>
  );
}
