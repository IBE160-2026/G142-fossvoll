"use client";

import { useEffect, useRef } from "react";

/** A line that takes focus when it appears, so it is read out; render it afresh for each answer. */
export function FocusedLine({ children }: { children: string }) {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    line.current?.focus();
  }, []);
  return (
    <p ref={line} tabIndex={-1} className="type-body">
      {children}
    </p>
  );
}
