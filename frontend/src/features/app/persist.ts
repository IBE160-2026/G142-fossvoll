/**
 * Asks the browser to keep this origin's storage (IndexedDB) under storage pressure.
 * A refusal, a missing API or an error is silent: resolves false.
 */
export async function requestPersistentStorage(
  storage: Pick<StorageManager, "persist" | "persisted"> | undefined = globalThis.navigator?.storage,
): Promise<boolean> {
  try {
    if (typeof storage?.persist !== "function") return false;
    if (typeof storage.persisted === "function" && (await storage.persisted())) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}
