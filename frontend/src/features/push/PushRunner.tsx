"use client";

import { useEffect, useRef, useState } from "react";
import { useDeviceSetting } from "@/data/device-settings";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { hasSubscription, notificationPermission, pushSupport, registerDevice, unregisterDevice } from "./push-client";
import { usePermission, useWeeklyGreeting } from "./use-weekly-greeting";

/**
 * Keeps this device's push subscription in step with the account's choice: opted in, signed in,
 * online and permitted means subscribed (and known to the server); opted out means dropped.
 * Renders nothing, asks nothing (permission is only ever asked from a tap) and never blocks.
 */
export function PushRunner() {
  const optedIn = useWeeklyGreeting();
  const token = useDeviceSetting("authToken");
  const expired = useDeviceSetting("authExpired");
  const { online } = useConnectivity();
  const permission = usePermission();
  const running = useRef(false);
  const again = useRef(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (optedIn === undefined || token === undefined || expired === undefined) return;
    // A change while a job runs is picked up by one more round when it ends.
    if (running.current) {
      again.current = true;
      return;
    }
    if (pushSupport() !== "ok") return;
    const usable = token && expired !== true ? token : null;
    const job = async () => {
      if (optedIn === true && usable && online && notificationPermission() === "granted") await registerDevice(usable);
      else if (optedIn === false && (await hasSubscription())) await unregisterDevice(online ? usable : null);
    };
    running.current = true;
    job()
      .catch((cause: unknown) => console.error("RepRoute: push subscription failed", cause))
      .finally(() => {
        running.current = false;
        if (again.current) {
          again.current = false;
          setRound((n) => n + 1);
        }
      });
  }, [optedIn, token, expired, online, permission, round]);

  return null;
}
