import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { RpgBox } from "@/features/kit/RpgBox";
import { TextLink } from "@/features/kit/TextLink";
import { documentTitle } from "./document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.not-found.title"]),
};

/** Bokmål 404 for unknown paths. */
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-(--spacing-card-gap) px-gutter-mobile py-6 tablet:px-gutter-wide">
      <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {ui["screen.not-found.title"]}
        </h1>
        <p>{ui["screen.not-found.line"]}</p>
        <div>
          <TextLink href="/">{ui["screen.not-found.home"]}</TextLink>
        </div>
      </RpgBox>
    </main>
  );
}
