"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ui from "@content/ui.nb.json";
import { cx } from "./cx";
import { BuddyIcon, ChartIcon, HomeIcon, PlanIcon } from "./icons";

export const TABS = [
  { href: "/", label: ui["tab.hjem"], Icon: HomeIcon },
  { href: "/plan", label: ui["tab.plan"], Icon: PlanIcon },
  { href: "/fremgang", label: ui["tab.fremgang"], Icon: ChartIcon },
  { href: "/buddy", label: ui["tab.buddy"], Icon: BuddyIcon },
] as const;

interface TabBarProps {
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Overrides the current path (for the component test page). */
  current?: string;
  className?: string;
}

/**
 * Hjem · Plan · Fremgang · Buddy. A bottom bar below the desktop breakpoint and a
 * left rail from it (the caller positions it). Active tab: mustard indicator and
 * `aria-current="page"`.
 */
export function TabBar({ label = ui["tab.nav.label"], current, className }: TabBarProps) {
  const pathname = usePathname();
  const active = current ?? pathname;

  return (
    <nav aria-label={label} className={cx("bar tab-bar", className)}>
      <ul
        className={cx(
          "grid min-h-(--tab-bar-min-height) grid-cols-4 px-2 pt-1 pb-[max(var(--spacing-4),env(safe-area-inset-bottom))]",
          "desktop:min-h-0 desktop:grid-cols-1 desktop:content-start desktop:gap-2 desktop:px-1 desktop:py-4",
        )}
      >
        {TABS.map(({ href, label: tabLabel, Icon }) => (
          <li key={href} className="flex">
            <Link
              href={href}
              aria-current={active === href || (href !== "/" && active.startsWith(`${href}/`)) ? "page" : undefined}
              className={cx(
                "tab-link type-tab-label flex min-h-hit-min flex-1 flex-col items-center justify-center gap-1 py-1 text-center [overflow-wrap:anywhere]",
                "desktop:min-h-[72px]",
              )}
            >
              <span className="tab-icon grid h-[34px] w-hit-min place-items-center">
                <Icon />
              </span>
              {tabLabel}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
