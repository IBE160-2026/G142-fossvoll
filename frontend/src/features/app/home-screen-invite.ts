"use client";

import { useState, useSyncExternalStore } from "react";
import { setDeviceSetting, useDeviceSetting } from "@/data/device-settings";
import { shouldInviteToHomeScreen } from "./platform";

const noSubscribe = () => () => {};
const never = () => false;

export interface HomeScreenInvite {
  /** `pending` while the dismissal flag loads, so a dismissed invite never flashes. */
  state: "pending" | "show" | "hidden";
  /** "Ok": hides it for good on this device and moves focus to the view's `<h1>`. */
  dismiss: () => Promise<void>;
}

/**
 * Buddy invites iPhone Safari users (not running from the Home Screen) to add the app to
 * the Home Screen, once. Hjem shows it in its one Speech box, in place of the greeting.
 */
export function useHomeScreenInvite(): HomeScreenInvite {
  const eligible = useSyncExternalStore(noSubscribe, shouldInviteToHomeScreen, never);
  const dismissed = useDeviceSetting("homeScreenInviteDismissed");
  // Hides it for this page view even if storing the dismissal fails.
  const [hidden, setHidden] = useState(false);

  const dismiss = async () => {
    try {
      await setDeviceSetting("homeScreenInviteDismissed", true);
    } catch {
      // No local store: it shows again on the next visit.
    } finally {
      setHidden(true);
      document.querySelector<HTMLElement>("main h1")?.focus();
    }
  };

  let state: HomeScreenInvite["state"];
  if (!eligible || hidden || dismissed === true) state = "hidden";
  else if (dismissed === undefined) state = "pending";
  else state = "show";
  return { state, dismiss };
}
