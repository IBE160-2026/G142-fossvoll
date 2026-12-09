"use client";

import { useState, useSyncExternalStore } from "react";
import ui from "@content/ui.nb.json";
import { setDeviceSetting, useDeviceSetting } from "@/data/device-settings";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { shouldInviteToHomeScreen } from "./platform";

const noSubscribe = () => () => {};
const never = () => false;

/**
 * Buddy invites iPhone Safari users (not running from the Home Screen) to add the app to
 * the Home Screen, once: "Ok" hides it for good on this device.
 */
export function HomeScreenInvite() {
  const eligible = useSyncExternalStore(noSubscribe, shouldInviteToHomeScreen, never);
  // undefined while loading: wait, so a dismissed invite never flashes.
  const dismissed = useDeviceSetting("homeScreenInviteDismissed");
  // Hides it for this page view even if storing the dismissal fails.
  const [hidden, setHidden] = useState(false);
  if (!eligible || hidden || dismissed === undefined || dismissed === true) return null;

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

  return (
    <SpeechBox
      pages={[ui["install.invite"]]}
      actions={<ButtonSecondary onClick={() => void dismiss()}>{ui["install.ok"]}</ButtonSecondary>}
    />
  );
}
