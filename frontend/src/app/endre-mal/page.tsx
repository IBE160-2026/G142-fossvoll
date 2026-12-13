import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { EndreMalView } from "@/features/endre-mal/EndreMalView";
import { documentTitle } from "../document-title";

// Endre mål: full screen, outside the tab shell (no Tab bar or rail), like onboarding. The
// step name joins the title on the client as the User moves between steps.
export const metadata: Metadata = {
  title: documentTitle(ui["endre.title"]),
};

export default function EndreMalPage() {
  return <EndreMalView />;
}
