import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { PremiumView } from "@/features/buddy/PremiumView";
import { documentTitle } from "../../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.premium.title"]),
};

export default function PremiumPage() {
  return <PremiumView />;
}
