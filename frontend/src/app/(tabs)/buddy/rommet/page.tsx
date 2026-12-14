import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { TabView } from "../../tab-view";
import { documentTitle } from "../../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.rommet.title"]),
};

/** Placeholder until Story 7.2 lands; it keeps the Buddy tab's row from leading nowhere. */
export default function RommetPage() {
  return <TabView title={ui["screen.rommet.title"]} line={ui["buddy.coming-soon"]} />;
}
