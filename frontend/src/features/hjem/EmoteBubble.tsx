"use client";

import { HeartIcon } from "@/features/kit/icons";
import type { Mood } from "@/rules/mood";

interface EmoteBubbleProps {
  mood: Mood;
  /** The message: the button's name, shown in the Speech box when tapped. */
  message: string;
  onTap: () => void;
}

/**
 * Buddy's Emote bubble: a heart when he is happy, ":(" when sad. A 44 × 44 button at a fixed
 * offset above Buddy, named by its message; a tap shows the message in the Speech box.
 */
export function EmoteBubble({ mood, message, onTap }: EmoteBubbleProps) {
  return (
    <button
      type="button"
      aria-label={message}
      onClick={onTap}
      data-mood={mood}
      className="emote-bubble px-box px-outline absolute top-1 left-1/2 ml-[44px] grid h-[44px] w-[44px] place-items-center"
    >
      {mood === "happy" ? (
        <HeartIcon scale={4} className="text-notice" />
      ) : (
        <span aria-hidden="true" className="type-pixel-label">
          :(
        </span>
      )}
    </button>
  );
}
