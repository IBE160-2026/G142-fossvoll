import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cx } from "./cx";

type RpgBoxProps<T extends ElementType> = {
  as?: T;
  /** Hard 3 px drop under the box (raised). */
  drop?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

/** Cream card with inset line and notched 3 px ink outline. Base for cards, sheets and dialogs. */
export function RpgBox<T extends ElementType = "div">({
  as,
  drop = false,
  className,
  children,
  ...rest
}: RpgBoxProps<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag className={cx("rpg-box px-box px-outline px-inset", drop && "px-drop", className)} {...rest}>
      {children}
    </Tag>
  );
}
