import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { RommetView } from "@/features/buddy/RommetView";
import { documentTitle } from "../../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.rommet.title"]),
};

export default function RommetPage() {
  return <RommetView />;
}
