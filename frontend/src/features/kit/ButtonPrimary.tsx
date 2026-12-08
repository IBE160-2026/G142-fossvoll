import type { ComponentPropsWithoutRef, MouseEvent } from "react";
import { cx } from "./cx";

type ButtonPrimaryProps = Omit<ComponentPropsWithoutRef<"button">, "disabled"> & {
  /** Disabled only while an action saves. Never disabled for missing input. */
  busy?: boolean;
};

/**
 * The one big action per screen. Its label is a short letters-only word in
 * `pixel-hero`, falling back to `pixel-label` when the button is under 360 px wide.
 * While busy it stays focusable (`aria-disabled`) and ignores clicks, so keyboard
 * focus is never dropped mid-save.
 */
export function ButtonPrimary({ busy = false, className, children, type, onClick, ...rest }: ButtonPrimaryProps) {
  // Never natively disabled, even if a caller sneaks `disabled` through.
  const safeRest: Record<string, unknown> = { ...rest };
  delete safeRest.disabled;
  return (
    <button
      {...safeRest}
      type={type ?? "button"}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        if (busy) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={cx(
        "btn-primary px-box px-outline px-bevel px-drop px-press @container",
        "flex min-h-button-primary-height w-full items-center justify-center px-4 py-2",
        className,
      )}
    >
      <span className="btn-label type-pixel-hero text-center uppercase @max-[360px]:type-pixel-label">
        {children}
      </span>
    </button>
  );
}
