import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { PlanView } from "@/features/plan/PlanView";
import { documentTitle } from "../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.plan.title"]),
};

export default function PlanPage() {
  return <PlanView />;
}
