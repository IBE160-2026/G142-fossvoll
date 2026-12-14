import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { TabView } from "../../tab-view";
import { documentTitle } from "../../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.premium.title"]),
};

/** Placeholder until Story 7.3 lands; it keeps the Buddy tab's row from leading nowhere. */
export default function PremiumPage() {
  return <TabView title={ui["screen.premium.title"]} line={ui["buddy.coming-soon"]} />;
}
