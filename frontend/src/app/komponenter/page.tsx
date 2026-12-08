import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { RpgBox } from "@/features/kit/RpgBox";
import { documentTitle } from "../document-title";
import { KitDemo } from "./kit-demo";

// Component test route: ships (so axe runs on the production build), but is not in
// the Tab bar and is kept out of search indexes.
export const metadata: Metadata = {
  title: documentTitle(ui["screen.komponenter.title"]),
  robots: { index: false, follow: false },
};

export default function KomponenterPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-(--spacing-card-gap) px-gutter-mobile py-6 tablet:px-gutter-wide">
      <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {ui["screen.komponenter.title"]}
        </h1>
        <p>{ui["kit.intro"]}</p>
      </RpgBox>
      <KitDemo />
    </main>
  );
}
