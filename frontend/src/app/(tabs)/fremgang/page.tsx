import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { FremgangView } from "@/features/fremgang/FremgangView";
import { documentTitle } from "../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.fremgang.title"]),
};

export default function FremgangPage() {
  return <FremgangView />;
}
