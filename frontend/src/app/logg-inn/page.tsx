import type { Metadata } from "next";
import ui from "@content/ui.nb.json";
import { SignInView } from "@/features/account/SignInView";
import { documentTitle } from "../document-title";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.signin.title"]),
};

export default function SignInPage() {
  return <SignInView />;
}
