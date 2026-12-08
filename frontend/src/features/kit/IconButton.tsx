import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "./cx";

type IconButtonProps = Omit<ComponentPropsWithoutRef<"button">, "aria-label" | "children"> & {
  /** Accessible name, always set ("Tilbake", "Lukk"). */
  label: string;
  icon: ReactNode;
};

/** 44 × 44 hit area around a 3× pixel icon. Cream on bars, ink on cards. */
export function IconButton({ label, icon, className, type, ...rest }: IconButtonProps) {
  return (
    <button
      type={type ?? "button"}
      aria-label={label}
      className={cx(
        "icon-button inline-grid size-(--icon-button-size) shrink-0 place-items-center",
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}
