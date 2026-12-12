import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { OnboardingGate } from "@/features/onboarding/OnboardingGate";
import { RomScreen } from "@/features/rom/RomScreen";
import { documentTitle } from "../document-title";

// Treningsrommet: full screen, outside the tab shell (no Tab bar). The Workout name joins
// the title on the client once the Session snapshot has loaded.
export const metadata: Metadata = {
  title: documentTitle(ui["screen.rom.title"]),
};

export default function RomPage() {
  return (
    <OnboardingGate>
      <RomScreen />
    </OnboardingGate>
  );
}
