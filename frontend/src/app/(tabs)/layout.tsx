import type { ReactNode } from "react";
import { TabBar } from "@/features/kit/TabBar";

/**
 * Shell for the four tab views: content on the wall, the Tab bar as a bottom bar
 * below the desktop breakpoint and as a left rail from it.
 */
export default function TabsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col desktop:flex-row">
      <main className="flex flex-1 flex-col gap-(--spacing-card-gap) px-gutter-mobile py-6 tablet:px-gutter-wide">
        {children}
      </main>
      <TabBar className="sticky bottom-0 z-10 desktop:order-first desktop:top-0 desktop:h-dvh desktop:w-rail-width desktop:shrink-0" />
    </div>
  );
}
