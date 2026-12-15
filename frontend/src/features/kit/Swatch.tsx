"use client";

import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { cx } from "./cx";
import { CursorIcon } from "./icons";
import { PremiumTag } from "./PremiumTag";

interface SwatchProps {
  /** The group it belongs to, e.g. "Hud"; part of its accessible name. */
  group: string;
  /** The option's name, e.g. "Fersken"; part of its accessible name. */
  name: string;
  selected: boolean;
  onSelect: () => void;
  /** Colours drawn as bands of a square (an option that is a colour). */
  colors?: readonly string[];
  /** Short visible text for an option that is a shape or a switch ("Kort", "På"). */
  text?: string;
  /** A Premium item: carries the PREMIUM tag and "– Premium" in its name; never selected. */
  premium?: boolean;
  className?: string;
}

/**
 * A Swatch: a square of the option's colours (or a short word), at least 44 px, ink
 * outline. Tap = apply. Selected = the ▶ cursor and a thicker frame (never colour alone).
 * Named by option and state: "Hud: Fersken, valgt". Put a group of them in a `fieldset`
 * with a visible `legend`. A Premium Swatch shows the PREMIUM tag and its name ends "– Premium".
 */
export function Swatch({ group, name, selected, onSelect, colors, text, premium, className }: SwatchProps) {
  const label = format(selected ? ui["swatch.name-selected"] : ui["swatch.name"], {
    group,
    name: premium ? format(ui["premium.item"], { name }) : name,
  });
  return (
    <button
      type="button"
      aria-label={label}
      data-selected={selected ? "true" : undefined}
      className={cx(
        "swatch px-box px-outline flex items-center justify-center",
        premium && "swatch-premium",
        className,
      )}
      onClick={onSelect}
    >
      {colors && (
        <span className="swatch-colors" aria-hidden="true">
          {colors.map((color, i) => (
            <span key={`${color}-${i}`} className="swatch-band" style={{ backgroundColor: color }} />
          ))}
        </span>
      )}
      {text && (
        <span className="swatch-text type-caption px-1" aria-hidden="true">
          {text}
        </span>
      )}
      {premium && <PremiumTag decorative className="swatch-tag" />}
      {selected && (
        <span className="swatch-cursor" aria-hidden="true">
          <CursorIcon scale={2} />
        </span>
      )}
    </button>
  );
}
