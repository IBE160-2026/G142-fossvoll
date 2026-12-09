import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { cx } from "./cx";
import { IconButton } from "./IconButton";
import { BackIcon } from "./icons";

interface HeaderBarProps {
  title: ReactNode;
  sub?: ReactNode;
  /** Shows the back icon button ("Tilbake"). */
  onBack?: () => void;
  /**
   * Element for the title; the view's own `<h1>` lives elsewhere unless this says so (an
   * `h1` here is focusable from script, as the view-change focus target). `div` for a
   * title made of blocks (the Hjem HUD).
   */
  titleAs?: "h1" | "h2" | "p" | "div";
  /** Trailing controls (e.g. the Offline indicator). The slot keeps a 44 px height. */
  end?: ReactNode;
  className?: string;
}

/**
 * Teal bar for inner screens: optional back button, title, a muted sub-line and optional
 * trailing controls. Wraps.
 */
export function HeaderBar({ title, sub, onBack, titleAs = "p", end, className }: HeaderBarProps) {
  const Title = titleAs;
  return (
    <div className={cx("bar header-bar flex items-center gap-2 px-2 py-2", className)}>
      {onBack && <IconButton label={ui["a11y.back"]} icon={<BackIcon />} onClick={onBack} />}
      <div className={cx("min-w-0 flex-1 py-1", !onBack && "px-2")}>
        <Title className="type-title" tabIndex={Title === "h1" ? -1 : undefined}>
          {title}
        </Title>
        {sub && <p className="type-caption text-on-bar-muted">{sub}</p>}
      </div>
      {end !== undefined && <div className="flex min-h-(--icon-button-size) shrink-0 items-center">{end}</div>}
    </div>
  );
}
