/// <reference lib="webworker" />
// The service worker, bundled by esbuild through src/app/serwist/[path]/route.ts.
import { defaultCache } from "@serwist/turbopack/worker";
import { NetworkOnly, Serwist, type PrecacheEntry, type SerwistGlobalConfig } from "serwist";
import { noticeFrom } from "./rules/push-payload";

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
  // The API is never cached: its answers are the User's own data (a pull, the Story 8.3 export),
  // must not outlive a sign-out in Cache Storage, and an offline app must fail, not replay them.
  runtimeCaching: [
    { matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith("/api/"), handler: new NetworkOnly() },
    ...defaultCache,
  ],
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

// The weekly greeting (Story 7.5) is the only push there is. A push always shows a notification
// (the subscription is `userVisibleOnly`), and a tap on it opens or focuses the app.
self.addEventListener("push", (event) => {
  const notice = noticeFrom(event.data?.text());
  event.waitUntil(self.registration.showNotification(notice.title, notice.options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = String((event.notification.data as { url?: string } | undefined)?.url ?? "/");
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows[0];
      if (open) await open.focus();
      else await self.clients.openWindow(url);
    })(),
  );
});
