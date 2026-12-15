"use client";

import { useEffect, useRef } from "react";
import ui from "@content/ui.nb.json";
import { AlertIcon } from "@/features/kit/icons";

/**
 * The line under a password form when the server says there were too many attempts. It takes
 * focus when it appears, so it is read out; render it afresh for each refusal.
 */
export function LimitedLine() {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    line.current?.focus();
  }, []);
  return (
    <p ref={line} tabIndex={-1} className="text-field-error flex items-center gap-2">
      <AlertIcon scale={2} className="text-field-error-icon shrink-0" />
      {ui["account.limited"]}
    </p>
  );
}
