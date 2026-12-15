import { ApiError } from "@/api/client";
import { exportData } from "@/api/identity";
import { markAuthExpired, usableToken } from "@/data/account";
import { outboxCount } from "@/data/sync-store";
import { syncEngine } from "@/sync";

/**
 * What came of "Last ned dataene mine": `done` (the file is saved), `incomplete` (saved, but some
 * changes on this phone are not synced and so are not in it), no connection (`offline`), too many
 * downloads (`limited`), a login that has run out (`expired`), or any other `failed`.
 */
export type DownloadResult = "done" | "incomplete" | "offline" | "limited" | "expired" | "failed";

/** How long the sync before the download may take; the file is made without it after this. */
export const SYNC_WAIT_MS = 15_000;

/** The file's name: the day it was made, from the server's own clock. */
export function exportFileName(exportedAt: string): string {
  return `reproute-data-${exportedAt.slice(0, 10)}.json`;
}

/** Hands the text to the browser as a file download; it is never shown inside the app. */
export function saveAsFile(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Gives the browser time to start the download before the address is released.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Tries one sync so the file is complete, asks the server for everything it holds and saves it
 * as a file. Never blocks training or loses local data: every failure just says so.
 */
export async function downloadMyData(save: (name: string, text: string) => void = saveAsFile): Promise<DownloadResult> {
  if (!(await usableToken())) return "expired";
  await Promise.race([syncEngine.trigger(), new Promise<void>((resolve) => setTimeout(resolve, SYNC_WAIT_MS))]);
  // The sync may have found the login turned down.
  const token = await usableToken();
  if (!token) return "expired";
  let file;
  try {
    file = await exportData(token);
  } catch (cause: unknown) {
    if (!(cause instanceof ApiError)) throw cause;
    if (cause.status === 401) {
      await markAuthExpired();
      return "expired";
    }
    if (cause.status === 429) return "limited";
    return cause.code === "network" ? "offline" : "failed";
  }
  save(exportFileName(file.exportedAt), JSON.stringify(file, null, 2));
  return (await outboxCount()) > 0 ? "incomplete" : "done";
}
