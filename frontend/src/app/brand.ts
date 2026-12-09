// Brand colours for places CSS variables can't reach (web manifest, theme-color meta, app
// icons). They mirror tokens in src/styles/tokens.css; brand.test.ts fails on drift.
export const BRAND_COLORS = {
  /** `colors.bar`: theme colour and icon background. */
  bar: "#1D4A4C",
  /** `colors.surface-wall`: splash background. */
  surfaceWall: "#C4734A",
  /** `colors.on-bar`: the icon's house. */
  onBar: "#FFF4E4",
  /** `colors.outline`: the icon's notched outline. */
  outline: "#2B1C17",
} as const;
