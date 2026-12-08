"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

type Announce = (message: string) => void;

const StatusContext = createContext<Announce>(() => {});

/** Announces one message per event through the view's single polite status region. */
export function useStatus(): Announce {
  return useContext(StatusContext);
}

/**
 * Provides `useStatus()` and renders the one `role="status"` region every view has.
 * Visually hidden: what it says is already visible elsewhere (e.g. a Toast).
 */
export function StatusProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const announce = useCallback<Announce>((next) => {
    // Clear first, so the same message twice is still announced twice.
    clearTimeout(timer.current);
    setMessage("");
    timer.current = setTimeout(() => setMessage(next), 50);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <StatusContext.Provider value={announce}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </div>
    </StatusContext.Provider>
  );
}
