import type { ReactNode } from "react";
import { RpgBox } from "@/features/kit/RpgBox";

/**
 * A full screen with its own `<h1>`, outside the tab shell and the onboarding gate: a mailed link
 * opens here on a phone that may never have used RepRoute.
 */
export function StandaloneScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-(--spacing-card-gap) px-gutter-mobile pt-[calc(var(--spacing-6)+env(safe-area-inset-top))] pb-6 tablet:px-gutter-wide">
      <RpgBox drop className="px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {title}
        </h1>
      </RpgBox>
      {children}
    </main>
  );
}
