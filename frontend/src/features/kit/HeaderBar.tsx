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
  /** Element for the title; the view's own `<h1>` lives elsewhere unless this says so. */
  titleAs?: "h1" | "h2" | "p";
  className?: string;
}

/** Teal bar for inner screens: optional back button, title and a muted sub-line. Wraps. */
export function HeaderBar({ title, sub, onBack, titleAs = "p", className }: HeaderBarProps) {
  const Title = titleAs;
  return (
    <div className={cx("bar header-bar flex items-center gap-2 px-2 py-2", className)}>
      {onBack && <IconButton label={ui["a11y.back"]} icon={<BackIcon />} onClick={onBack} />}
      <div className={cx("min-w-0 flex-1 py-1", !onBack && "px-2")}>
        <Title className="type-title">{title}</Title>
        {sub && <p className="type-caption text-on-bar-muted">{sub}</p>}
      </div>
    </div>
  );
}
