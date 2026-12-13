import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { InnstillingerView } from "@/features/buddy/InnstillingerView";
import { documentTitle } from "../../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.innstillinger.title"]),
};

export default function InnstillingerPage() {
  return <InnstillingerView />;
}
