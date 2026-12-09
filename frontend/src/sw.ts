/// <reference lib="webworker" />
// The service worker, bundled by esbuild through src/app/serwist/[path]/route.ts.
import { defaultCache } from "@serwist/turbopack/worker";
import { Serwist, type PrecacheEntry, type SerwistGlobalConfig } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

/** Wait this long for the network before a navigation falls back to the precache. */
const NAVIGATION_TIMEOUT_MS = 3000;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: { cleanupOutdatedCaches: true },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: defaultCache,
});

/**
 * Navigations are network-first with a precache fallback: online you get the latest HTML;
 * offline, after a slow-network timeout or on a 5xx, the page precached at install, so the
 * shell cold-loads with no network. Paths that are not precached fall back to Hjem.
 */
async function handleNavigation(request: Request): Promise<Response> {
  const raw = fetch(request).catch(() => undefined);
  // A 5xx counts as no answer; it is only served when nothing is precached either.
  const network = raw.then((response) => (response && response.status >= 500 ? undefined : response));
  const timeout = new Promise<undefined>((resolve) => setTimeout(resolve, NAVIGATION_TIMEOUT_MS));
  const fast = await Promise.race([network, timeout]);
  if (fast) return fast;
  const pathname = new URL(request.url).pathname.replace(/(.)\/+$/, "$1");
  const cached = (await serwist.matchPrecache(pathname)) ?? (await serwist.matchPrecache("/"));
  if (cached) return cached;
  return (await network) ?? (await raw) ?? Response.error();
}

self.addEventListener("install", serwist.handleInstall);
self.addEventListener("activate", serwist.handleActivate);
self.addEventListener("message", serwist.handleCache);
// Navigations first, so the precache route (cache-first) never serves page HTML online.
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate" && event.request.method === "GET") {
    event.respondWith(handleNavigation(event.request));
    return;
  }
  serwist.handleFetch(event);
});
