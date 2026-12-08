import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { documentTitle } from "../../document-title";
import { TabView } from "../tab-view";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.plan.title"]),
};

// Placeholder until the real Plan arrives in a later story.
export default function PlanPage() {
  return <TabView title={ui["screen.plan.title"]} line={ui["screen.plan.placeholder"]} />;
}
