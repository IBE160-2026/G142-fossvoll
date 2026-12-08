import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { HomeScreenInvite } from "@/features/app/HomeScreenInvite";
import { documentTitle } from "../document-title";
import { TabView } from "./tab-view";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.hjem.title"]),
};

// Placeholder until the real Hjem arrives in a later story.
export default function HjemPage() {
  return (
    <>
      <TabView title={ui["screen.hjem.title"]} line={ui["screen.hjem.placeholder"]} />
      <HomeScreenInvite />
    </>
  );
}
