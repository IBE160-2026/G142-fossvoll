"use client";

import { useEffect } from "react";
import { armFirstTap, configureFeedback } from "./feedback";
import { useAnimationsOn, useSoundOn, useVibrationOn } from "./use-feedback-settings";

/**
 * Keeps sound and vibration current for `feedback.ts`, arms "no sound before the first tap",
 * and marks `<html data-motion>` "reduced" or "full" so the CSS and the walk code follow
 * Animasjoner. Until the setting has loaded the attribute is absent and the system's
 * reduced-motion rule applies. Renders nothing.
 */
export function DeviceFeedback() {
  const sound = useSoundOn();
  const vibration = useVibrationOn();
  const animations = useAnimationsOn();

  useEffect(() => armFirstTap(), []);
  useEffect(() => {
    if (sound !== undefined) configureFeedback({ sound });
  }, [sound]);
  useEffect(() => {
    if (vibration !== undefined) configureFeedback({ vibration });
  }, [vibration]);
  useEffect(() => {
    if (animations !== undefined) document.documentElement.dataset.motion = animations ? "full" : "reduced";
  }, [animations]);
  return null;
}
