import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { PersonvernView } from "@/features/privacy/PersonvernView";
import { documentTitle } from "../document-title";

// Outside the tab shell and the onboarding gate (Story 8.5): readable from Step 1 before an
// account exists, and precached so it opens offline.
export const metadata: Metadata = {
  title: documentTitle(ui["screen.personvern.title"]),
};

export default function PersonvernPage() {
  return <PersonvernView />;
}
