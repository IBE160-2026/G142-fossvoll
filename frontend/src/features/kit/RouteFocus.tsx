"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * On a client-side view change (not the first load), moves focus to the new view's
 * `<h1>`, so keyboard and screen-reader users start at the top of the new view.
 */
export function RouteFocus() {
  const pathname = usePathname();
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    document.querySelector<HTMLElement>("main h1")?.focus();
  }, [pathname]);

  return null;
}
