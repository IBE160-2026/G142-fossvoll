import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { MenuRow } from "@/features/kit/MenuRow";
import { documentTitle } from "../../document-title";
import { TabView } from "../tab-view";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.buddy.title"]),
};

// Placeholder until the real Buddy arrives in a later story; Innstillinger is the first row.
export default function BuddyPage() {
  return (
    <>
      <TabView title={ui["screen.buddy.title"]} line={ui["screen.buddy.placeholder"]} />
      <nav aria-label={ui["buddy.menu.label"]} className="flex flex-col">
        <MenuRow href="/buddy/innstillinger">{ui["buddy.menu.innstillinger"]}</MenuRow>
      </nav>
    </>
  );
}
