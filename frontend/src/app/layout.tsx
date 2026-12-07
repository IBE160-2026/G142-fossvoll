import type { Metadata } from "next";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { documentTitle } from "./document-title";
import "./globals.css";

export const metadata: Metadata = {
  title: documentTitle(ui["screen.hjem.title"]),
  applicationName: ui["app.name"],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="nb" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
