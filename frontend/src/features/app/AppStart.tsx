"use client";

import { useEffect } from "react";
import { openDb } from "@/data/db";
import { useOnboarding } from "@/data/onboarding";
import { ensureUserSettings } from "@/data/user-settings";
import { requestPersistentStorage } from "./persist";
import { purgeApiCaches } from "./purge-api-cache";

/**
 * Opens the local database, makes sure `user-settings` exists and asks for persistent
 * storage, and drops any `/api/*` answers an older build left in Cache Storage. The plan is no longer seeded here: a new install goes through onboarding.
 */
export async function startApp(): Promise<void> {
  void requestPersistentStorage();
  void purgeApiCaches();
  await openDb();
  await ensureUserSettings();
}

/**
 * Runs `startApp()` once on the client. Renders nothing. Marks `<html data-app-started>`
 * when done, a signal the end-to-end tests wait for.
 */
export function AppStart() {
  // Reads the onboarding state on every page, so a view reached by a route change (from
  // a page without the gate) already knows it and has its `<h1>` for the focus move.
  useOnboarding();
  useEffect(() => {
    startApp()
      .then(() => {
        document.documentElement.dataset.appStarted = "true";
      })
      .catch((error: unknown) => {
        // No local store (e.g. storage blocked): the shell still works, Hjem stays in its
        // cold-load state.
        console.error("RepRoute: app start failed (local store)", error);
      });
  }, []);
  return null;
}
