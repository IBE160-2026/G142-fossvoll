"use client";

import ui from "@content/ui.nb.json";
import { IconButton } from "@/features/kit/IconButton";
import { OfflineIcon } from "@/features/kit/icons";

interface OfflineIndicatorProps {
  /** Whether the explanation Speech box is showing. */
  expanded: boolean;
  /** Id of the explanation Speech box. */
  controls: string;
  onToggle: () => void;
}

/** Pixel cloud-with-slash in a 44 × 44 Icon button; tapping toggles the explanation. */
export function OfflineIndicator({ expanded, controls, onToggle }: OfflineIndicatorProps) {
  return (
    <IconButton
      label={ui["offline.indicator"]}
      icon={<OfflineIcon />}
      aria-expanded={expanded}
      aria-controls={expanded ? controls : undefined}
      onClick={onToggle}
    />
  );
}
