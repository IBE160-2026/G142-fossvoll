import ui from "@content/ui.nb.json";
import { cx } from "./cx";

/**
 * The PREMIUM tag: a small coral-light box, ink outline, ink label. Label only: on a Swatch the
 * name carries "Premium" (`decorative`: the label is generated content, so it is not part of the
 * Swatch's visible text, which must stay inside its accessible name); on the Premium card the tag
 * is the text.
 */
export function PremiumTag({ decorative = false, className }: { decorative?: boolean; className?: string }) {
  return (
    <span
      aria-hidden={decorative ? "true" : undefined}
      data-label={decorative ? ui["premium.tag"] : undefined}
      className={cx(
        "premium-tag px-box px-outline inline-block px-2 pb-1 uppercase",
        decorative ? "premium-tag-generated" : "type-pixel-label",
        className,
      )}
    >
      {decorative ? null : ui["premium.tag"]}
    </span>
  );
}
