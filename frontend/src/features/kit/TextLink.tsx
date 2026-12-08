import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { cx } from "./cx";
import { RightIcon } from "./icons";

/** Standalone 44 px link with a trailing ▶. Navigates; never performs a data action. */
export function TextLink({ className, children, ...rest }: ComponentPropsWithoutRef<typeof Link>) {
  return (
    <Link
      className={cx(
        "text-link type-body inline-flex min-h-(--text-link-min-height) items-center gap-2 px-1",
        className,
      )}
      {...rest}
    >
      {children}
      <RightIcon scale={2} />
    </Link>
  );
}
