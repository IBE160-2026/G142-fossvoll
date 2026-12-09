"use client";

import { useEffect } from "react";
import { openDb } from "@/data/db";
import { ensureUserSettings } from "@/data/user-settings";
import { requestPersistentStorage } from "./persist";

/** Opens the local database, makes sure `user-settings` exists, asks for persistent storage. */
export async function startApp(): Promise<void> {
  void requestPersistentStorage();
  await openDb();
  await ensureUserSettings();
}

/**
 * Runs `startApp()` once on the client. Renders nothing. Marks `<html data-app-started>`
 * when done, a signal the end-to-end tests wait for.
 */
export function AppStart() {
  useEffect(() => {
    startApp()
      .then(() => {
        document.documentElement.dataset.appStarted = "true";
      })
      .catch((error: unknown) => {
        // No local store (e.g. storage blocked): the shell still works, nothing to show.
        console.error("RepRoute: local data store unavailable", error);
      });
  }, []);
  return null;
}
