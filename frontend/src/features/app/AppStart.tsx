"use client";

import { useEffect } from "react";
import { openDb } from "@/data/db";
import { ensureSeedPlan } from "@/data/plan";
import { ensureUserSettings } from "@/data/user-settings";
import { requestPersistentStorage } from "./persist";

/**
 * Opens the local database, makes sure `user-settings` exists, seeds the temporary plan on
 * first start and asks for persistent storage. A failed seed stores nothing and is retried
 * on the next start; Hjem stays in its cold-load state meanwhile.
 */
export async function startApp(): Promise<void> {
  void requestPersistentStorage();
  await openDb();
  await ensureUserSettings();
  await ensureSeedPlan();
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
        // No local store (e.g. storage blocked) or a failed seed (retried next start):
        // the shell still works, Hjem stays in its cold-load state.
        console.error("RepRoute: app start failed (local store or plan seed)", error);
      });
  }, []);
  return null;
}
