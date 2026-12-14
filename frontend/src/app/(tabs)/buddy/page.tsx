import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { RoomScene } from "@/features/hjem/RoomScene";
import { MenuRow } from "@/features/kit/MenuRow";
import { documentTitle } from "../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.buddy.title"]),
};

/** The Buddy tab: Buddy at 6× in the home room above the four Menu rows. */
export default function BuddyPage() {
  return (
    <>
      <h1 tabIndex={-1} className="sr-only">
        {ui["screen.buddy.title"]}
      </h1>
      {/* Full bleed: under the header, across the gutters, as on Hjem. */}
      <div className="-mx-gutter-mobile -mt-6 tablet:mx-0 tablet:mt-0">
        <RoomScene mood="happy" />
      </div>
      <nav aria-label={ui["buddy.menu.label"]} className="mx-auto flex w-full max-w-[480px] flex-col">
        <MenuRow href="/buddy/utseende">{ui["buddy.menu.utseende"]}</MenuRow>
        <MenuRow href="/buddy/rommet">{ui["buddy.menu.rommet"]}</MenuRow>
        <MenuRow href="/buddy/innstillinger">{ui["buddy.menu.innstillinger"]}</MenuRow>
        <MenuRow href="/buddy/premium">{ui["buddy.menu.premium"]}</MenuRow>
      </nav>
    </>
  );
}
