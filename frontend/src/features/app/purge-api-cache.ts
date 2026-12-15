/**
 * Removes every stored answer from `/api/*` out of Cache Storage. Before Story 8.3 the service
 * worker's default cache kept `GET /api/*` (the sync pull, and later the data export), and the
 * network-only rule does not remove what an older build already stored: those answers hold the
 * User's records and would outlive a sign-out. Safe to run on every start; never throws.
 */
export async function purgeApiCaches(): Promise<number> {
  if (typeof caches === "undefined") return 0;
  let removed = 0;
  try {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        if (new URL(request.url).pathname.startsWith("/api/") && (await cache.delete(request))) removed += 1;
      }
    }
  } catch {
    // Cache Storage is unavailable or blocked: nothing stored there to protect.
  }
  return removed;
}
