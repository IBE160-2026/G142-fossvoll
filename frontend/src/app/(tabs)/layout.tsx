import type { ReactNode } from "react";
import { AppHeader } from "@/features/app/AppHeader";
import { OnboardingGate } from "@/features/onboarding/OnboardingGate";
import { TabBar } from "@/features/kit/TabBar";

/**
 * Shell for the four tab views: the header bar and content on the wall, the Tab bar as a
 * bottom bar below the desktop breakpoint and as a left rail from it. Pads for the side
 * safe areas (the viewport covers the whole screen); the header and Tab bar pad top and bottom.
 */
export default function TabsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <OnboardingGate>
      <div className="flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] desktop:flex-row">
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader />
          <main className="flex flex-1 flex-col gap-(--spacing-card-gap) px-gutter-mobile py-6 tablet:px-gutter-wide">
            {children}
          </main>
        </div>
        <TabBar className="sticky bottom-0 z-10 desktop:order-first desktop:top-0 desktop:h-dvh desktop:w-rail-width desktop:shrink-0" />
      </div>
    </OnboardingGate>
  );
}
