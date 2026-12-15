import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { ResetPasswordView } from "@/features/account/ResetPasswordView";
import { documentTitle } from "../document-title";

// The token is a query parameter (`?token=`), so this stays one static page the service worker can
// precache. `no-referrer` keeps the token out of the Referer of anything the page loads or opens.
export const metadata: Metadata = {
  title: documentTitle(ui["screen.reset.title"]),
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return <ResetPasswordView />;
}
