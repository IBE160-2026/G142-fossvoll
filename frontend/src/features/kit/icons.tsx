// Pixel icons as inline SVG: one path per icon in art pixels, drawn at a whole-number
// scale (3× by default) with crisp edges. Always decorative: the control carries the name.
import type { ReactElement } from "react";

interface PixelIconProps {
  /** Art pixels per CSS pixel step. */
  scale?: number;
  className?: string;
}

function pixelIcon(width: number, height: number, d: string) {
  function PixelIcon({ scale = 3, className }: PixelIconProps): ReactElement {
    return (
      <svg
        className={className}
        width={width * scale}
        height={height * scale}
        viewBox={`0 0 ${width} ${height}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        <path fill="currentColor" d={d} />
      </svg>
    );
  }
  return PixelIcon;
}

// Tab icons (DESIGN.md mock key-hjem.html: t-home, t-plan, t-chart, t-buddy).
export const HomeIcon = pixelIcon(
  9,
  8,
  "M4 0h1v1h-1zM3 1h1v1h-1zM5 1h1v1h-1zM2 2h1v1h-1zM6 2h1v1h-1zM1 3h1v1h-1zM8 3h1v1h-1zM0 4h2v1h-2zM7 4h2v1h-2zM1 5h1v1h-1zM4 5h2v1h-2zM7 5h1v1h-1zM1 6h1v1h-1zM4 6h2v1h-2zM7 6h1v1h-1zM1 7h8v1h-8z",
);
export const PlanIcon = pixelIcon(
  9,
  8,
  "M2 0h5v1h-5zM0 1h3v1h-3zM6 1h3v1h-3zM0 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM4 3h3v1h-3zM8 3h1v1h-1zM0 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM2 5h1v1h-1zM4 5h3v1h-3zM8 5h1v1h-1zM0 6h1v1h-1zM8 6h1v1h-1zM0 7h9v1h-9z",
);
export const ChartIcon = pixelIcon(
  9,
  8,
  "M0 0h1v1h-1zM0 1h1v1h-1zM6 1h2v1h-2zM0 2h1v1h-1zM2 2h2v1h-2zM6 2h2v1h-2zM0 3h1v1h-1zM2 3h2v1h-2zM6 3h2v1h-2zM0 4h1v1h-1zM2 4h2v1h-2zM5 4h3v1h-3zM0 5h1v1h-1zM2 5h2v1h-2zM5 5h3v1h-3zM0 6h1v1h-1zM2 6h6v1h-6zM0 7h9v1h-9z",
);
export const BuddyIcon = pixelIcon(
  8,
  8,
  "M2 0h4v1h-4zM1 1h6v1h-6zM0 2h1v1h-1zM7 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM5 3h1v1h-1zM7 3h1v1h-1zM0 4h1v1h-1zM7 4h1v1h-1zM0 5h1v1h-1zM7 5h1v1h-1zM1 6h1v1h-1zM6 6h1v1h-1zM2 7h4v1h-4z",
);

/** Chevron ▶ for text links (mock i-right). */
export const RightIcon = pixelIcon(
  5,
  7,
  "M0 0h2v1h-2zM1 1h2v1h-2zM2 2h2v1h-2zM3 3h2v1h-2zM2 4h2v1h-2zM1 5h2v1h-2zM0 6h2v1h-2z",
);
/** Back chevron (mirror of RightIcon). */
export const BackIcon = pixelIcon(
  5,
  7,
  "M3 0h2v1h-2zM2 1h2v1h-2zM1 2h2v1h-2zM0 3h2v1h-2zM1 4h2v1h-2zM2 5h2v1h-2zM3 6h2v1h-2z",
);
/** Close ×. */
export const CloseIcon = pixelIcon(
  7,
  7,
  "M0 0h2v1h-2zM5 0h2v1h-2zM1 1h2v1h-2zM4 1h2v1h-2zM2 2h3v1h-3zM3 3h1v1h-1zM2 4h3v1h-3zM1 5h2v1h-2zM4 5h2v1h-2zM0 6h2v1h-2zM5 6h2v1h-2z",
);
/** ▶ cursor (mock t-play). */
export const CursorIcon = pixelIcon(
  4,
  7,
  "M0 0h1v1h-1zM0 1h2v1h-2zM0 2h3v1h-3zM0 3h4v1h-4zM0 4h3v1h-3zM0 5h2v1h-2zM0 6h1v1h-1z",
);
/** ▼ more indicator. */
export const MoreIcon = pixelIcon(7, 4, "M0 0h7v1h-7zM1 1h5v1h-5zM2 2h3v1h-3zM3 3h1v1h-1z");
/** Cloud with a slash: the Offline indicator. */
export const OfflineIcon = pixelIcon(
  12,
  9,
  "M1 0h1v1h-1zM2 1h1v1h-1zM5 1h3v1h-3zM3 2h1v1h-1zM8 2h1v1h-1zM2 3h3v1h-3zM9 3h2v1h-2zM1 4h1v1h-1zM5 4h1v1h-1zM11 4h1v1h-1zM1 5h1v1h-1zM6 5h1v1h-1zM11 5h1v1h-1zM2 6h6v1h-6zM9 6h2v1h-2zM8 7h1v1h-1zM9 8h1v1h-1z",
);
/** − on a Stepper. */
export const MinusIcon = pixelIcon(7, 7, "M0 3h7v1h-7z");
/** + on a Stepper. */
export const PlusIcon = pixelIcon(7, 7, "M3 0h1v3h-1zM0 3h7v1h-7zM3 4h1v3h-1z");
/** ✓ done (Set pips, Mini-map). */
export const CheckIcon = pixelIcon(
  7,
  5,
  "M6 0h1v1h-1zM5 1h1v1h-1zM0 2h1v1h-1zM4 2h1v1h-1zM1 3h1v1h-1zM3 3h1v1h-1zM2 4h1v1h-1z",
);
/** "!" beside an inline error line ("Sjekk tallet"). */
export const AlertIcon = pixelIcon(2, 7, "M0 0h2v4h-2zM0 5h2v2h-2z");
/** ▲ up (mirror of MoreIcon). */
export const UpIcon = pixelIcon(7, 4, "M3 0h1v1h-1zM2 1h3v1h-3zM1 2h5v1h-5zM0 3h7v1h-7z");
/** ▼ down. */
export const DownIcon = MoreIcon;

export const MoonIcon = pixelIcon(7, 7, "M2 0h3v1h-3zM1 1h2v1h-2zM0 2h2v3h-2zM1 5h2v1h-2zM2 6h4v1h-4zM5 5h2v1h-2z");

export const HeartIcon = pixelIcon(7, 6, "M1 0h2v1h-2zM4 0h2v1h-2zM0 1h7v2h-7zM1 3h5v1h-5zM2 4h3v1h-3zM3 5h1v1h-1z");
