"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/features/kit/cx";
import { releaseDocumentTitle } from "@/features/onboarding/use-document-title";
import { markArrivedFromApp } from "./arrival";

/** A text link to the privacy note at `/personvern`; remembers that Back may use the history. */
export function PrivacyLink({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Link
      href="/personvern"
      onClick={(event) => {
        // A plain click navigates inside the app; a new-tab click leaves this page as it is.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        markArrivedFromApp();
        releaseDocumentTitle();
      }}
      className={cx("text-link type-body inline-flex min-h-(--text-link-min-height) items-center px-1", className)}
    >
      {children}
    </Link>
  );
}
