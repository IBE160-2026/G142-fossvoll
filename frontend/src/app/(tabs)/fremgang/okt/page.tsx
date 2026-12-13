import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { OktDetaljView } from "@/features/fremgang/OktDetaljView";
import { documentTitle } from "../../../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["okt.title"]),
};

// The Session id is a query parameter (`?id=`), so this stays one static page the service worker can precache.
export default function OktDetaljPage() {
  return <OktDetaljView />;
}
