import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { documentTitle } from "../../document-title";
import { TabView } from "../tab-view";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.buddy.title"]),
};

// Placeholder until the real Buddy arrives in a later story.
export default function BuddyPage() {
  return <TabView title={ui["screen.buddy.title"]} line={ui["screen.buddy.placeholder"]} />;
}
