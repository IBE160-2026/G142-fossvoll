import type { Metadata } from "next";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { RouteFocus } from "@/features/kit/RouteFocus";
import { StatusProvider } from "@/features/kit/StatusRegion";
import "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: ui["app.name"],
  applicationName: ui["app.name"],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="nb">
      <body>
        <StatusProvider>
          {children}
          <RouteFocus />
        </StatusProvider>
      </body>
    </html>
  );
}
