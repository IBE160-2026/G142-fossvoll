import type { MetadataRoute } from "next";
import ui from "@content/ui.nb.json";
import { BRAND_COLORS } from "./brand";

/** Web app manifest. No `orientation`: the app works in portrait and landscape. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: ui["app.name"],
    short_name: ui["app.name"],
    lang: "nb",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: BRAND_COLORS.bar,
    background_color: BRAND_COLORS.surfaceWall,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
