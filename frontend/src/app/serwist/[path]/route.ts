import { randomUUID } from "node:crypto";
import { createSerwistRoute } from "@serwist/turbopack";
import { PAGE_ROUTES } from "@/app/page-routes";

// One revision per build: the page HTML changes with every build (new chunk hashes).
const revision = randomUUID();

/**
 * Serves the service worker at /serwist/sw.js (prerendered at build). It precaches the
 * build output in .next/static (JS, CSS, the Pixelify Sans woff2, the bundled content
 * strings), public/ (icons) and the page routes.
 */
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/sw.ts",
  useNativeEsbuild: false,
  globPatterns: [
    ".next/static/**/*.{js,css,html,ico,png,svg,webp,json,webmanifest,woff,woff2}",
    "public/**/*",
  ],
  additionalPrecacheEntries: [...PAGE_ROUTES, "/manifest.webmanifest", "/favicon.ico"].map((url) => ({ url, revision })),
});
