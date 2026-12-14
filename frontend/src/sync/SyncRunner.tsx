"use client";

import { useEffect, useRef } from "react";
import { useDeviceSetting } from "@/data/device-settings";
import { useOutboxCount } from "@/data/sync-store";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { syncEngine } from "./index";

/**
 * Starts a sync on app open, when the connection comes back and after a save (the outbox
 * grew). Renders nothing, announces nothing and is never awaited by a write. It does not run
 * in the background: only while the app is open.
 */
export function SyncRunner() {
  const token = useDeviceSetting("authToken");
  const expired = useDeviceSetting("authExpired");
  const count = useOutboxCount();
  const { online } = useConnectivity();
  const last = useRef<{ token: string | null | undefined; online: boolean; count: number } | null>(null);

  useEffect(() => {
    // A refused or run-out login pauses the sync until the User signs in again.
    if (!token || expired === undefined || expired === true || !online || count === undefined) return;
    const before = last.current;
    last.current = { token, online, count };
    // A pushed entry leaving the outbox shrinks the count: that alone needs no new run.
    if (before && before.token === token && before.online === online && count < before.count) return;
    void syncEngine.trigger();
  }, [token, expired, online, count]);

  return null;
}
