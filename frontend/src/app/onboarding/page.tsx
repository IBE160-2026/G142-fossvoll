import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { OnboardingView } from "@/features/onboarding/OnboardingView";
import { documentTitle } from "../document-title";

// Onboarding: full screen, outside the tab shell (no Tab bar or rail). The step name joins
// the title on the client as the User moves between steps.
export const metadata: Metadata = {
  title: documentTitle(ui["screen.onboarding.title"]),
};

export default function OnboardingPage() {
  return <OnboardingView />;
}
