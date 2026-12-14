import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SerwistProvider } from "@serwist/turbopack/react";
import ui from "@content/ui.nb.json";
import { AppStart } from "@/features/app/AppStart";
import { ConnectivityProvider } from "@/features/app/ConnectivityProvider";
import { DeviceFeedback } from "@/features/app/DeviceFeedback";
import { PushRunner } from "@/features/push/PushRunner";
import { SyncRunner } from "@/sync/SyncRunner";
import { RouteFocus } from "@/features/kit/RouteFocus";
import { StatusProvider } from "@/features/kit/StatusRegion";
import { BRAND_COLORS } from "./brand";
import "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: ui["app.name"],
  applicationName: ui["app.name"],
  appleWebApp: { title: ui["app.name"] },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

// Edge to edge on notched phones: the header and the Tab bar pad for the safe areas.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: BRAND_COLORS.bar,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="nb">
      <body>
        {/* The service worker only runs in production builds. Connectivity changes never reload. */}
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === "development"}
          reloadOnOnline={false}
        >
          <StatusProvider>
            <ConnectivityProvider>
              {children}
              <RouteFocus />
              <AppStart />
              <DeviceFeedback />
              <SyncRunner />
              <PushRunner />
            </ConnectivityProvider>
          </StatusProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
