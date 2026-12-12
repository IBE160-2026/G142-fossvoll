"use client";

import { useEffect } from "react";

/**
 * Keeps `document.title` at `title` while the view is mounted. Next sets its own page title
 * when a client route change finishes (the redirect from Hjem), which can land after the
 * view's first effect, so a change by anyone else is put right at once.
 */
export function useDocumentTitle(title: string | undefined): void {
  useEffect(() => {
    if (title === undefined) return;
    document.title = title;
    const observer = new MutationObserver(() => {
      if (document.title !== title) document.title = title;
    });
    // The whole head: Next may swap the `<title>` element itself, not only its text.
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [title]);
}
