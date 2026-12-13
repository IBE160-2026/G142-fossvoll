import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { cx } from "./cx";
import { RightIcon } from "./icons";

/** A Menu row that navigates: the whole row is the target, at least 44 px tall, with a trailing ▶. */
export function MenuRow({ className, children, ...rest }: ComponentPropsWithoutRef<typeof Link>) {
  return (
    <Link className={cx("menu-row flex items-center justify-between gap-2 px-4 py-2", className)} {...rest}>
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
      <RightIcon scale={2} className="shrink-0" />
    </Link>
  );
}
