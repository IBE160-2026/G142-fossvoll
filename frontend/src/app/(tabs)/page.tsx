import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { HjemView } from "@/features/hjem/HjemView";
import { documentTitle } from "../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.hjem.title"]),
};

export default function HjemPage() {
  return <HjemView />;
}
