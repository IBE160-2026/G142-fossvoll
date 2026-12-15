"use client";

import { useEffect } from "react";

const watching = new Set<MutationObserver>();

/**
 * Stops every view from holding the title. A link that leaves the view calls this before it
 * navigates: the next page's own title is written in the same commit that unmounts the view, and
 * would otherwise be put back to the old one by the watcher.
 */
export function releaseDocumentTitle(): void {
  for (const observer of watching) observer.disconnect();
  watching.clear();
}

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
    watching.add(observer);
    return () => {
      observer.disconnect();
      watching.delete(observer);
    };
  }, [title]);
}
