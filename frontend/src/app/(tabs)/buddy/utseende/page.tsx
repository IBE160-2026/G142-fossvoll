import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { UtseendeView } from "@/features/buddy/UtseendeView";
import { documentTitle } from "../../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.utseende.title"]),
};

export default function UtseendePage() {
  return <UtseendeView />;
}
