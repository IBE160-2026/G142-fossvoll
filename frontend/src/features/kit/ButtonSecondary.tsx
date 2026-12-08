import type { ComponentPropsWithoutRef } from "react";
import { cx } from "./cx";

/** Cream button with bevels: Hopp over, Lukk, Bytt øvelse. */
export function ButtonSecondary({ className, type, ...rest }: ComponentPropsWithoutRef<"button">) {
  return (
    <button
      type={type ?? "button"}
      className={cx(
        "btn-secondary px-box px-outline px-bevel px-drop px-press type-button",
        "inline-flex min-h-button-secondary-height items-center justify-center gap-2 px-5 py-2 text-center",
        className,
      )}
      {...rest}
    />
  );
}
