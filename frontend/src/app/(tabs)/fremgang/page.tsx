import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { documentTitle } from "../../document-title";
import { TabView } from "../tab-view";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.fremgang.title"]),
};

// Placeholder until the real Fremgang arrives in a later story.
export default function FremgangPage() {
  return <TabView title={ui["screen.fremgang.title"]} line={ui["screen.fremgang.placeholder"]} />;
}
